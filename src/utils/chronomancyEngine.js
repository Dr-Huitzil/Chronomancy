// src/utils/chronomancyEngine.js - Deterministic Time Accounting, Date Keys, Anchor Projection, Collisions & Grove XP

import { timeStringToMinutes } from './timeUtils.js';

export const CURRENT_SCHEMA_VERSION = 3;

/**
 * Returns local calendar date key as YYYY-MM-DD
 */
export function getDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Parses a YYYY-MM-DD string into a local Date at noon (avoids DST midnight shift)
 */
export function parseDateKey(dateKey) {
  if (!dateKey || typeof dateKey !== 'string') return new Date();
  const [y, m, d] = dateKey.split('-').map(Number);
  if (!y || !m || !d) return new Date();
  return new Date(y, m - 1, d, 12, 0, 0);
}

/**
 * Formats an ISO YYYY-MM-DD due date cleanly while gracefully passing through legacy strings
 */
export function formatDueDateLabel(dueDate) {
  if (!dueDate) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) {
    const d = parseDateKey(dueDate);
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  }
  return dueDate;
}

/**
 * Returns the 7 days (Mon..Sun) for the week containing referenceDateKey
 */
export function getWeekDates(referenceDateKey = getDateKey()) {
  const ref = parseDateKey(referenceDateKey);
  const todayKey = getDateKey();
  const jsDay = ref.getDay(); // 0=Sun, 1=Mon...6=Sat
  const offsetToMon = jsDay === 0 ? -6 : 1 - jsDay;

  const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const monday = new Date(ref);
  monday.setDate(ref.getDate() + offsetToMon);

  return dayNames.map((dayName, idx) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + idx);
    const dateKey = getDateKey(d);
    return {
      dayName,
      dateKey,
      dayNumber: d.getDate(),
      monthIndex: d.getMonth(),
      isToday: dateKey === todayKey,
      isSelected: dateKey === referenceDateKey
    };
  });
}

/**
 * Projects recurring anchors onto a dateKey unless already materialized or dismissed for that date
 */
export function getEffectiveScheduleForDate(
  dateKey,
  schedulesByDate = {},
  recurringAnchors = [],
  dismissedAnchorsByDate = {}
) {
  const concreteBlocks = schedulesByDate[dateKey] || [];
  const dismissedIds = new Set(dismissedAnchorsByDate[dateKey] || []);
  const weekdayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const weekday = weekdayNames[parseDateKey(dateKey).getDay()];

  const existingOriginIds = new Set(
    concreteBlocks.map(b => b.originAnchorId || (b.isRecurring ? b.id : null)).filter(Boolean)
  );
  const existingSignatures = new Set(
    concreteBlocks.map(b => `${b.time}_${(b.title || '').toLowerCase()}`)
  );

  const projectedAnchors = (recurringAnchors || [])
    .filter(anchor => {
      if (!anchor.days?.includes(weekday)) return false;
      if (dismissedIds.has(anchor.id)) return false;
      if (existingOriginIds.has(anchor.id)) return false;
      if (existingSignatures.has(`${anchor.time}_${(anchor.title || '').toLowerCase()}`)) return false;
      return true;
    })
    .map(anchor => ({
      ...anchor,
      id: `proj-${anchor.id}-${dateKey}`,
      originAnchorId: anchor.id,
      isProjectedAnchor: true,
      status: anchor.status || 'planned'
    }));

  return [...concreteBlocks, ...projectedAnchors].sort((a, b) =>
    (a.time || '').localeCompare(b.time || '')
  );
}

/**
 * Detects overlapping blocks on a day's schedule (returns colliding block IDs and pairs)
 */
export function detectScheduleCollisions(schedule = []) {
  const intervals = schedule
    .filter(b => b.time && b.duration > 0)
    .map(b => {
      const start = timeStringToMinutes(b.time);
      const end = start + (Number(b.duration) || 0);
      return { id: b.id, title: b.title, type: b.type, start, end, hasBreak: b.hasBreak, breakStart: b.breakStart, breakDuration: b.breakDuration };
    })
    .sort((a, b) => a.start - b.start);

  const collidingIds = new Set();
  const collisions = [];

  for (let i = 0; i < intervals.length; i++) {
    for (let j = i + 1; j < intervals.length; j++) {
      const a = intervals[i];
      const b = intervals[j];
      if (b.start >= a.end) break;

      // Allow a routine/lunch block if it sits inside a work block's carved break window
      const bFitsInABreak =
        a.hasBreak &&
        a.breakStart &&
        b.type === 'routine' &&
        b.start >= timeStringToMinutes(a.breakStart) &&
        b.end <= timeStringToMinutes(a.breakStart) + (a.breakDuration || 0);

      if (!bFitsInABreak) {
        collidingIds.add(a.id);
        collidingIds.add(b.id);
        collisions.push({ aId: a.id, bId: b.id, aTitle: a.title, bTitle: b.title });
      }
    }
  }

  return { collidingIds, collisions };
}

/**
 * Finds unallocated daytime gaps (07:00 - 23:00) >= 15 minutes
 */
export function findUnallocatedDayGaps(schedule = []) {
  const sorted = [...schedule]
    .filter(b => b.time && b.duration)
    .map(b => {
      const startMin = timeStringToMinutes(b.time);
      return { startMin, endMin: startMin + Number(b.duration) };
    })
    .sort((a, b) => a.startMin - b.startMin);

  const gaps = [];
  let cursor = 420; // 07:00 AM
  const dayEnd = 1380; // 23:00 PM

  for (const block of sorted) {
    if (block.startMin > cursor + 14) {
      const gapMins = block.startMin - cursor;
      const startH = String(Math.floor(cursor / 60)).padStart(2, '0');
      const startM = String(cursor % 60).padStart(2, '0');
      const endH = String(Math.floor(block.startMin / 60)).padStart(2, '0');
      const endM = String(block.startMin % 60).padStart(2, '0');
      gaps.push({ start: `${startH}:${startM}`, end: `${endH}:${endM}`, duration: gapMins });
    }
    cursor = Math.max(cursor, block.endMin);
  }

  if (cursor + 14 < dayEnd) {
    const gapMins = dayEnd - cursor;
    const startH = String(Math.floor(cursor / 60)).padStart(2, '0');
    const startM = String(cursor % 60).padStart(2, '0');
    gaps.push({ start: `${startH}:${startM}`, end: '23:00', duration: gapMins });
  }

  return gaps.slice(0, 4);
}

/**
 * Computes live zero-sum 1,440-minute audit totals from a schedule and user budget
 */
export function calculateDailyAudit(schedule = [], user = {}) {
  const dailyCapacity = Number(user.dailyCapacityMinutes) || 1440;
  const sleepMinutes = Math.max(0, Number(user.sleepMinutesBudget ?? 480));

  let workNetMinutes = 0;
  let breakAndRoutineMinutes = 0;
  let frictionMinutes = 0;
  let focusMinutes = 0;
  let leakMinutes = 0;
  let otherMinutes = 0;

  for (const block of schedule) {
    const dur = Math.max(0, Number(block.duration) || 0);
    if (block.type === 'work') {
      const breakDur = block.hasBreak ? Math.min(dur, Math.max(0, Number(block.breakDuration) || 0)) : 0;
      workNetMinutes += dur - breakDur;
      breakAndRoutineMinutes += breakDur;
    } else if (block.type === 'routine') {
      breakAndRoutineMinutes += dur;
    } else if (block.type === 'friction') {
      frictionMinutes += dur;
    } else if (block.type === 'study' || block.type === 'project' || block.type === 'cert') {
      focusMinutes += dur;
    } else if (block.type === 'leak') {
      leakMinutes += dur;
    } else {
      otherMinutes += dur;
    }
  }

  const allocatedWakeMinutes =
    workNetMinutes +
    breakAndRoutineMinutes +
    frictionMinutes +
    focusMinutes +
    leakMinutes +
    otherMinutes;

  const totalAllocatedMinutes = sleepMinutes + allocatedWakeMinutes;
  const remainingMargin = Math.max(0, dailyCapacity - totalAllocatedMinutes);
  const overCapacityMinutes = Math.max(0, totalAllocatedMinutes - dailyCapacity);
  const batteryPercent = Math.min(100, Math.round((totalAllocatedMinutes / dailyCapacity) * 100));

  return {
    dailyCapacity,
    sleepMinutes,
    workNetMinutes,
    breakAndRoutineMinutes,
    frictionMinutes,
    focusMinutes,
    leakMinutes,
    otherMinutes,
    allocatedWakeMinutes,
    totalAllocatedMinutes,
    remainingMargin,
    overCapacityMinutes,
    batteryPercent
  };
}

/**
 * Computes exact elapsed milliseconds for a wall-clock-anchored focus session
 */
export function getFocusSessionElapsedMs(session, nowMs = Date.now()) {
  if (!session) return 0;
  const base = Number(session.accumulatedMs) || 0;
  if (!session.isRunning || !session.startedAtMs) return base;
  return base + Math.max(0, nowMs - session.startedAtMs);
}

/**
 * Awards XP and plants a healthy specimen in The Grove when a block is completed
 */
export function applyBlockCompletionToGrove(grove, block) {
  if (!grove || !block || block.xpAwarded) return grove;
  if (!['study', 'project', 'cert', 'work'].includes(block.type)) return grove;

  const netMinutes = block.hasBreak
    ? Math.max(15, (block.duration || 0) - (block.breakDuration || 0))
    : Math.max(10, block.duration || 0);

  const earnedXp = block.type === 'work'
    ? Math.max(20, Math.round((netMinutes / 60) * 35))
    : Math.max(15, Math.round((netMinutes / 15) * 35));

  const attrKey =
    block.type === 'study'
      ? 'int'
      : block.type === 'cert'
      ? 'wis'
      : 'dex';

  const floraCatalog = {
    study: { name: 'Silver Ginkgo', iconType: 'tree-deciduous' },
    project: { name: 'Circuit Cedar', iconType: 'tree-pine' },
    cert: { name: 'Golden Redwood', iconType: 'tree-pine' },
    work: { name: 'Ironwood Oak', iconType: 'tree-deciduous' }
  };

  const chosenFlora = floraCatalog[block.type] || { name: 'Luminous Sprout', iconType: 'sprout' };

  const currentStat = grove.grindStats?.[attrKey] || { level: 1, currentXp: 0, nextLevelXp: 100 };
  let newXp = currentStat.currentXp + earnedXp;
  let newLevel = currentStat.level;
  let newNext = currentStat.nextLevelXp;

  while (newXp >= newNext) {
    newXp -= newNext;
    newLevel += 1;
    newNext = Math.round(newNext * 1.25);
  }

  const newTree = {
    id: `t-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    name: chosenFlora.name,
    category: block.title,
    minutes: netMinutes,
    status: 'healthy',
    iconType: chosenFlora.iconType,
    xp: earnedXp,
    sourceBlockId: block.id
  };

  return {
    ...grove,
    trees: [newTree, ...(grove.trees || [])],
    grindStats: {
      ...grove.grindStats,
      [attrKey]: {
        ...currentStat,
        level: newLevel,
        currentXp: newXp,
        nextLevelXp: newNext
      }
    }
  };
}

/**
 * Records a withered stump in The Grove when an active focus session is abandoned
 */
export function applyFocusWitherToGrove(grove, specimenTitle = 'Focus Session', elapsedMinutes = 0) {
  if (!grove) return grove;
  const stump = {
    id: `t-stump-${Date.now()}`,
    name: 'Withered Stump',
    category: `${specimenTitle} (Abandoned)`,
    minutes: Math.max(1, elapsedMinutes),
    status: 'withered',
    iconType: 'stump',
    xp: -25
  };

  return {
    ...grove,
    trees: [stump, ...(grove.trees || [])],
    grindStats: {
      ...grove.grindStats,
      totalWitheredStumpsThisMonth: (grove.grindStats?.totalWitheredStumpsThisMonth || 0) + 1
    }
  };
}

/**
 * Returns a clean blank-slate workspace preserving user preferences
 */
export function createBlankSlateData(currentUser = {}, todayKey = getDateKey()) {
  const sleepBudget = Number(currentUser.sleepMinutesBudget ?? 480);
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    user: {
      name: currentUser.name || 'Chronomancer',
      partnerName: currentUser.partnerName || 'Partner',
      dailyCapacityMinutes: 1440,
      sleepMinutesBudget: sleepBudget,
      wakingMinutesTarget: Math.max(0, 1440 - sleepBudget),
      latitude: typeof currentUser.latitude === 'number' ? currentUser.latitude : 37
    },
    recurringAnchors: [],
    dismissedAnchorsByDate: {},
    academics: [],
    certifications: [],
    chillingProjects: [],
    tasks: [],
    grove: {
      trees: [],
      grindStats: {
        int: { level: 1, currentXp: 0, nextLevelXp: 100, label: 'Intelligence (Study & Classes)' },
        dex: { level: 1, currentXp: 0, nextLevelXp: 100, label: 'Dexterity (Coding & Builds)' },
        wis: { level: 1, currentXp: 0, nextLevelXp: 100, label: 'Wisdom (Certifications & Books)' },
        streakDays: 0,
        totalWitheredStumpsThisMonth: 0
      }
    },
    schedulesByDate: { [todayKey]: [] },
    runwaySchedule: []
  };
}

/**
 * Migrates saved data (v1/v2 or partial JSON backup) to v3 schema cleanly
 */
export function migrateChronomancyData(raw, fallbackInitialData, todayKey = getDateKey()) {
  if (!raw || typeof raw !== 'object') {
    return {
      ...fallbackInitialData,
      schemaVersion: CURRENT_SCHEMA_VERSION,
      dismissedAnchorsByDate: {},
      schedulesByDate: {
        [todayKey]: fallbackInitialData.runwaySchedule || []
      }
    };
  }

  const user = {
    ...fallbackInitialData.user,
    ...(raw.user || {})
  };
  const sleepBudget = Number(user.sleepMinutesBudget ?? 480);
  user.sleepMinutesBudget = sleepBudget;
  user.dailyCapacityMinutes = 1440;
  user.wakingMinutesTarget = Math.max(0, 1440 - sleepBudget);
  if (typeof user.latitude !== 'number' || Number.isNaN(user.latitude)) {
    user.latitude = 37;
  }

  const existingByDate = raw.schedulesByDate && typeof raw.schedulesByDate === 'object'
    ? { ...raw.schedulesByDate }
    : {};

  if (!existingByDate[todayKey]) {
    existingByDate[todayKey] = Array.isArray(raw.runwaySchedule)
      ? raw.runwaySchedule
      : (fallbackInitialData.runwaySchedule || []);
  }

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    user,
    recurringAnchors: Array.isArray(raw.recurringAnchors) ? raw.recurringAnchors : fallbackInitialData.recurringAnchors,
    dismissedAnchorsByDate: raw.dismissedAnchorsByDate && typeof raw.dismissedAnchorsByDate === 'object' ? raw.dismissedAnchorsByDate : {},
    academics: Array.isArray(raw.academics) ? raw.academics : fallbackInitialData.academics,
    certifications: Array.isArray(raw.certifications) ? raw.certifications : fallbackInitialData.certifications,
    chillingProjects: Array.isArray(raw.chillingProjects) ? raw.chillingProjects : fallbackInitialData.chillingProjects,
    tasks: Array.isArray(raw.tasks) ? raw.tasks : fallbackInitialData.tasks,
    grove: raw.grove ? { ...fallbackInitialData.grove, ...raw.grove } : fallbackInitialData.grove,
    schedulesByDate: existingByDate,
    runwaySchedule: existingByDate[todayKey]
  };
}
