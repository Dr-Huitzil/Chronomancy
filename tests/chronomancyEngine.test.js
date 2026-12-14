import test from 'node:test';
import assert from 'node:assert/strict';
import {
  timeStringToMinutes,
  minutesToTimeString,
  formatDisplayTime,
  calculateDurationBetween,
  computeEndTime
} from '../src/utils/timeUtils.js';
import {
  getDateKey,
  formatDueDateLabel,
  getWeekDates,
  getEffectiveScheduleForDate,
  detectScheduleCollisions,
  findUnallocatedDayGaps,
  calculateDailyAudit,
  getFocusSessionElapsedMs,
  applyBlockCompletionToGrove,
  applyFocusWitherToGrove,
  createBlankSlateData,
  migrateChronomancyData
} from '../src/utils/chronomancyEngine.js';
import { getSolarDaylightProgress, calculateMoonPhase } from '../src/utils/solarLunarUtils.js';
import { initialData } from '../src/data/initialData.js';

test('timeUtils converts, wraps midnight, and formats 12h/24h correctly', () => {
  assert.equal(timeStringToMinutes('07:30'), 450);
  assert.equal(minutesToTimeString(1440 + 45), '00:45');
  assert.equal(calculateDurationBetween('23:30', '01:15'), 105);
  assert.equal(computeEndTime('23:00', 90), '00:30');
  assert.equal(formatDisplayTime('00:15', '12h'), '12:15 AM');
  assert.equal(formatDisplayTime('16:45', '12h'), '4:45 PM');
  assert.equal(formatDisplayTime('16:45', '24h'), '16:45');
});

test('calculateDailyAudit enforces 1,440-minute zero-sum conservation with carved breaks', () => {
  const schedule = [
    { id: '1', type: 'work', duration: 540, hasBreak: true, breakDuration: 60 },
    { id: '2', type: 'friction', duration: 70 },
    { id: '3', type: 'study', duration: 90 },
    { id: '4', type: 'leak', duration: 35 }
  ];
  const audit = calculateDailyAudit(schedule, { dailyCapacityMinutes: 1440, sleepMinutesBudget: 480 });

  assert.equal(audit.workNetMinutes, 480);
  assert.equal(audit.breakAndRoutineMinutes, 60);
  assert.equal(audit.frictionMinutes, 70);
  assert.equal(audit.focusMinutes, 90);
  assert.equal(audit.leakMinutes, 35);
  assert.equal(audit.allocatedWakeMinutes, 540 + 70 + 90 + 35);
  assert.equal(audit.totalAllocatedMinutes + audit.remainingMargin, 1440);
});

test('getEffectiveScheduleForDate projects anchors and respects overrides & dismissals', () => {
  const anchors = [
    { id: 'a1', title: 'Work Shift', time: '07:30', duration: 540, type: 'work', days: ['Mon', 'Tue'] },
    { id: 'a2', title: 'Commute', time: '07:00', duration: 30, type: 'friction', days: ['Mon'] }
  ];
  // 2026-12-14 is Monday
  const projected = getEffectiveScheduleForDate('2026-12-14', {}, anchors, {});
  assert.equal(projected.length, 2);
  assert.equal(projected[0].title, 'Commute');
  assert.equal(projected[1].isProjectedAnchor, true);

  // Dismiss Commute on Monday
  const withDismissal = getEffectiveScheduleForDate('2026-12-14', {}, anchors, { '2026-12-14': ['a2'] });
  assert.equal(withDismissal.length, 1);
  assert.equal(withDismissal[0].originAnchorId, 'a1');

  // Concrete override suppresses duplicate projection
  const concrete = { '2026-12-14': [{ id: 's1', originAnchorId: 'a1', title: 'Work Shift', time: '08:00', duration: 480, type: 'work' }] };
  const withConcrete = getEffectiveScheduleForDate('2026-12-14', concrete, anchors, {});
  assert.equal(withConcrete.filter(b => b.originAnchorId === 'a1').length, 1);
  assert.equal(withConcrete.find(b => b.originAnchorId === 'a1').id, 's1');
});

test('detectScheduleCollisions flags true overlaps and allows carved lunch routines', () => {
  const schedule = [
    { id: 'w1', title: 'Work Shift', time: '07:30', duration: 540, type: 'work', hasBreak: true, breakStart: '11:30', breakDuration: 60 },
    { id: 'l1', title: 'Lunch Walk', time: '11:30', duration: 45, type: 'routine' },
    { id: 's1', title: 'Overlap Study', time: '17:00', duration: 60, type: 'study' },
    { id: 's2', title: 'Overlap Code', time: '17:30', duration: 45, type: 'project' }
  ];

  const { collidingIds, collisions } = detectScheduleCollisions(schedule);
  assert.equal(collisions.length, 1);
  assert.equal(collidingIds.has('w1'), false);
  assert.equal(collidingIds.has('l1'), false);
  assert.equal(collidingIds.has('s1'), true);
  assert.equal(collidingIds.has('s2'), true);
});

test('findUnallocatedDayGaps finds open windows >= 15 minutes', () => {
  const gaps = findUnallocatedDayGaps([
    { time: '08:00', duration: 60 },
    { time: '10:00', duration: 60 }
  ]);
  assert.equal(gaps[0].start, '07:00');
  assert.equal(gaps[0].duration, 60);
  assert.equal(gaps[1].start, '09:00');
  assert.equal(gaps[1].duration, 60);
});

test('getFocusSessionElapsedMs computes wall-clock elapsed time across pause/resume', () => {
  const session = { isRunning: true, startedAtMs: 10000, accumulatedMs: 5000 };
  assert.equal(getFocusSessionElapsedMs(session, 25000), 20000);
  assert.equal(getFocusSessionElapsedMs({ isRunning: false, startedAtMs: null, accumulatedMs: 5000 }, 25000), 5000);
});

test('getWeekDates returns 7 consecutive Mon-Sun days containing reference date', () => {
  const week = getWeekDates('2026-12-13'); // Sunday Dec 13, 2026
  assert.equal(week.length, 7);
  assert.equal(week[0].dayName, 'Mon');
  assert.equal(week[0].dateKey, '2026-12-07');
  assert.equal(week[6].dayName, 'Sun');
  assert.equal(week[6].dateKey, '2026-12-13');
  assert.equal(week[6].isSelected, true);
});

test('applyBlockCompletionToGrove awards XP, handles level-up, and avoids double awarding', () => {
  const grove = {
    trees: [],
    grindStats: {
      int: { level: 1, currentXp: 80, nextLevelXp: 100 },
      dex: { level: 1, currentXp: 0, nextLevelXp: 100 },
      wis: { level: 1, currentXp: 0, nextLevelXp: 100 },
      totalWitheredStumpsThisMonth: 0
    }
  };

  const block = { id: 'b-1', title: 'CS 301 Proof', type: 'study', duration: 60, xpAwarded: false };
  const nextGrove = applyBlockCompletionToGrove(grove, block);

  assert.equal(nextGrove.trees.length, 1);
  assert.equal(nextGrove.trees[0].status, 'healthy');
  assert.equal(nextGrove.grindStats.int.level, 2);

  const duplicate = applyBlockCompletionToGrove(nextGrove, { ...block, xpAwarded: true });
  assert.equal(duplicate.trees.length, 1);

  const withered = applyFocusWitherToGrove(nextGrove, 'Abandon Test', 12);
  assert.equal(withered.trees.length, 2);
  assert.equal(withered.trees[0].status, 'withered');
  assert.equal(withered.grindStats.totalWitheredStumpsThisMonth, 1);
});

test('migrateChronomancyData, createBlankSlateData, and formatDueDateLabel work cleanly', () => {
  const todayKey = getDateKey(new Date(2026, 11, 13));
  const v1 = {
    user: { sleepMinutesBudget: 450 },
    runwaySchedule: [{ id: 'x1', title: 'Focus', time: '09:00', duration: 60, type: 'study' }]
  };
  const migrated = migrateChronomancyData(v1, initialData, todayKey);
  assert.equal(migrated.schemaVersion, 3);
  assert.equal(migrated.user.wakingMinutesTarget, 990);
  assert.equal(migrated.schedulesByDate[todayKey].length, 1);

  const blank = createBlankSlateData(migrated.user, todayKey);
  assert.equal(blank.tasks.length, 0);
  assert.equal(blank.recurringAnchors.length, 0);
  assert.equal(blank.user.sleepMinutesBudget, 450);

  assert.ok(formatDueDateLabel('2026-12-18').includes('18'));
  assert.equal(formatDueDateLabel('Friday'), 'Friday');
});

test('solarLunarUtils handles hemispheres and lunar phase bounds cleanly', () => {
  const northSummer = getSolarDaylightProgress(new Date(2026, 5, 21, 12, 0), '24h', 52);
  const southWinter = getSolarDaylightProgress(new Date(2026, 5, 21, 12, 0), '24h', -34);
  assert.ok(Number(northSummer.daylightHours) > 15);
  assert.ok(Number(southWinter.daylightHours) < 11);

  const lunar = calculateMoonPhase(new Date(2026, 11, 13));
  assert.ok(lunar.illumination >= 0 && lunar.illumination <= 100);
  assert.ok(lunar.moonEmoji.length > 0);
});
