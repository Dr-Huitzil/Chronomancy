// src/App.jsx - Main Application Shell for Chronomancy (Unified Composer, Persistent Focus Engine & Live Date Accounting)

import React, { useState, useEffect, useRef } from 'react';
import { CheckCircle2, RotateCcw, X, Play, Pause, Check, Sprout } from 'lucide-react';
import { initialData } from './data/initialData';
import { Navigation } from './components/Navigation';
import { SpanComposerModal } from './components/SpanComposerModal';
import { RunwayView } from './views/RunwayView';
import { GroveView } from './views/GroveView';
import { AuditView } from './views/AuditView';
import { TasksView } from './views/TasksView';
import {
  getDateKey,
  parseDateKey,
  migrateChronomancyData,
  createBlankSlateData,
  getEffectiveScheduleForDate,
  getFocusSessionElapsedMs,
  applyBlockCompletionToGrove,
  applyFocusWitherToGrove,
  calculateDailyAudit
} from './utils/chronomancyEngine';

export default function App() {
  const todayKey = getDateKey();
  const [selectedDate, setSelectedDate] = useState(todayKey);

  const [data, setData] = useState(() => {
    const saved = localStorage.getItem('chronomancy_data');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return migrateChronomancyData(parsed, initialData, todayKey);
      } catch (e) {
        console.error('Failed to parse saved chronomancy data', e);
      }
    }
    return migrateChronomancyData(null, initialData, todayKey);
  });

  const [currentView, setCurrentView] = useState('runway'); // 'runway' | 'tasks' | 'grove' | 'audit'
  const [isMobile, setIsMobile] = useState(() => typeof window !== 'undefined' ? window.innerWidth < 1024 : false);
  const [isPhone, setIsPhone] = useState(() => typeof window !== 'undefined' ? window.innerWidth < 768 : false);

  // Unified Span Composer Modal State
  const [composerState, setComposerState] = useState({
    isOpen: false,
    initialBlock: null,
    initialMode: 'schedule'
  });

  // Persistent Global Focus Session (survives view switches and page reloads)
  const [activeFocusSession, setActiveFocusSession] = useState(() => {
    const saved = localStorage.getItem('chronomancy_focus_session');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return null;
      }
    }
    return null;
  });
  const [focusNowMs, setFocusNowMs] = useState(() => Date.now());

  // Dismissed rollover prompt flag for this session
  const [rolloverDismissed, setRolloverDismissed] = useState(false);

  // In-app Toast Notification (with optional Undo)
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  const showToast = (message, options = {}) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({
      id: Date.now(),
      message,
      tone: options.tone || 'success',
      undoLabel: options.undoLabel || 'Undo',
      onUndo: options.onUndo || null
    });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, options.durationMs || 5000);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Sync data & active focus session to localStorage
  useEffect(() => {
    localStorage.setItem('chronomancy_data', JSON.stringify(data));
  }, [data]);

  useEffect(() => {
    if (activeFocusSession) {
      localStorage.setItem('chronomancy_focus_session', JSON.stringify(activeFocusSession));
    } else {
      localStorage.removeItem('chronomancy_focus_session');
    }
  }, [activeFocusSession]);

  // Theme, Accent & Time Format State
  const [theme, setTheme] = useState(() => localStorage.getItem('chronomancy_theme') || 'dark');
  const [accent, setAccent] = useState(() => localStorage.getItem('chronomancy_accent') || 'moss');
  const [timeFormat, setTimeFormat] = useState(() => localStorage.getItem('chronomancy_time_format') || '12h');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('chronomancy_theme', theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute('data-accent', accent);
    localStorage.setItem('chronomancy_accent', accent);
  }, [accent]);

  useEffect(() => {
    localStorage.setItem('chronomancy_time_format', timeFormat);
  }, [timeFormat]);

  const toggleTheme = () => setTheme(prev => (prev === 'dark' ? 'light' : 'dark'));

  // Responsive window resize observer
  useEffect(() => {
    const checkWidth = () => {
      setIsMobile(window.innerWidth < 1024);
      setIsPhone(window.innerWidth < 768);
    };
    checkWidth();
    window.addEventListener('resize', checkWidth);
    return () => window.removeEventListener('resize', checkWidth);
  }, []);

  // Effective schedules (with virtual recurring anchor projection)
  const activeSchedule = getEffectiveScheduleForDate(
    selectedDate,
    data.schedulesByDate,
    data.recurringAnchors,
    data.dismissedAnchorsByDate
  );

  const todaySchedule = getEffectiveScheduleForDate(
    todayKey,
    data.schedulesByDate,
    data.recurringAnchors,
    data.dismissedAnchorsByDate
  );

  // Yesterday unfinished focus blocks for Closeout / Rollover banner
  const yesterdayDate = parseDateKey(todayKey);
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterdayKey = getDateKey(yesterdayDate);
  const yesterdayConcrete = data.schedulesByDate?.[yesterdayKey] || [];
  const todayIds = new Set((data.schedulesByDate?.[todayKey] || []).map(b => b.rolledFromId || b.id));
  const unfinishedYesterdayBlocks = yesterdayConcrete.filter(
    b =>
      (b.status === 'planned' || b.status === 'active') &&
      ['study', 'project', 'cert', 'routine'].includes(b.type) &&
      !todayIds.has(b.id)
  );

  // Helper to update a specific date's concrete schedule while mirroring todayKey
  const applyScheduleForDate = (prev, dateKey, nextConcreteSchedule) => {
    const nextByDate = {
      ...(prev.schedulesByDate || {}),
      [dateKey]: nextConcreteSchedule
    };
    return {
      ...prev,
      schedulesByDate: nextByDate,
      runwaySchedule: dateKey === todayKey ? nextConcreteSchedule : (nextByDate[todayKey] || prev.runwaySchedule)
    };
  };

  // Unified Focus Timer Lifecycle
  const handleStartFocusSession = ({ title, type = 'study', mode = 'countdown', targetMinutes = 25 }) => {
    setActiveFocusSession({
      id: `focus-${Date.now()}`,
      title: title || 'Focused Flow Session',
      type,
      mode,
      targetMinutes,
      startedAtMs: Date.now(),
      accumulatedMs: 0,
      isRunning: true
    });
    setFocusNowMs(Date.now());
    showToast(`Started focus session: "${title || 'Focused Flow Session'}"`);
  };

  const handleToggleFocusSession = () => {
    setActiveFocusSession(prev => {
      if (!prev) return null;
      const now = Date.now();
      if (prev.isRunning) {
        return {
          ...prev,
          accumulatedMs: getFocusSessionElapsedMs(prev, now),
          startedAtMs: null,
          isRunning: false
        };
      }
      return {
        ...prev,
        startedAtMs: now,
        isRunning: true
      };
    });
    setFocusNowMs(Date.now());
  };

  const handleCompleteFocusSession = () => {
    if (!activeFocusSession) return;
    const elapsedMs = getFocusSessionElapsedMs(activeFocusSession, Date.now());
    const elapsedMins = activeFocusSession.mode === 'countdown'
      ? Math.max(1, Math.min(activeFocusSession.targetMinutes, Math.round(elapsedMs / 60000) || activeFocusSession.targetMinutes))
      : Math.max(1, Math.round(elapsedMs / 60000));

    const endDate = new Date();
    const startDate = new Date(endDate.getTime() - elapsedMins * 60000);
    const startTime = `${String(startDate.getHours()).padStart(2, '0')}:${String(startDate.getMinutes()).padStart(2, '0')}`;

    const completedBlock = {
      id: `s-focus-${Date.now()}`,
      title: activeFocusSession.title,
      time: startTime,
      duration: elapsedMins,
      type: activeFocusSession.type || 'study',
      category: activeFocusSession.type === 'project' ? 'Project' : activeFocusSession.type === 'cert' ? 'Certification' : 'Academic',
      status: 'completed',
      xpAwarded: true
    };

    setData(prev => {
      const todayConcrete = prev.schedulesByDate?.[todayKey] || [];
      const updatedGrove = applyBlockCompletionToGrove(prev.grove, { ...completedBlock, xpAwarded: false });
      return {
        ...applyScheduleForDate(prev, todayKey, [completedBlock, ...todayConcrete]),
        grove: updatedGrove
      };
    });

    const finishedTitle = activeFocusSession.title;
    setActiveFocusSession(null);
    showToast(`Specimen bloomed! Logged ${elapsedMins}m "${finishedTitle}" & awarded XP.`);
  };

  const handleAbandonFocusSession = () => {
    if (!activeFocusSession) return;
    const elapsedMins = Math.max(1, Math.round(getFocusSessionElapsedMs(activeFocusSession, Date.now()) / 60000));
    const title = activeFocusSession.title;
    setData(prev => ({
      ...prev,
      grove: applyFocusWitherToGrove(prev.grove, title, elapsedMins)
    }));
    setActiveFocusSession(null);
    showToast(`Session abandoned — "${title}" withered into a stump (-25 XP).`, { tone: 'warn' });
  };

  // Keep running focus timer ticked & auto-complete countdown at 00:00
  useEffect(() => {
    if (!activeFocusSession?.isRunning) return undefined;
    const interval = setInterval(() => {
      const now = Date.now();
      setFocusNowMs(now);
      if (activeFocusSession.mode === 'countdown') {
        const elapsedMs = getFocusSessionElapsedMs(activeFocusSession, now);
        if (elapsedMs >= activeFocusSession.targetMinutes * 60000) {
          handleCompleteFocusSession();
        }
      }
    }, 1000);
    return () => clearInterval(interval);
  });

  // Block creation & editing handlers (materializing projected anchors cleanly)
  const handleSaveBlock = (savedBlock, targetDate = selectedDate) => {
    let awardedXpMsg = null;

    setData(prev => {
      const currentConcrete = prev.schedulesByDate?.[targetDate] || [];
      const isProjected = Boolean(savedBlock.isProjectedAnchor || String(savedBlock.id).startsWith('proj-'));
      const concreteId = isProjected ? `s-${Date.now()}` : savedBlock.id;

      let finalBlock = {
        ...savedBlock,
        id: concreteId,
        isProjectedAnchor: false
      };

      let updatedGrove = prev.grove;
      if (finalBlock.status === 'completed' && !finalBlock.xpAwarded && ['study', 'project', 'cert', 'work'].includes(finalBlock.type)) {
        updatedGrove = applyBlockCompletionToGrove(prev.grove, finalBlock);
        finalBlock.xpAwarded = true;
        awardedXpMsg = `Completed "${finalBlock.title}" — Grove flora & XP updated.`;
      }

      const exists = !isProjected && currentConcrete.some(b => b.id === finalBlock.id);
      const updatedConcrete = exists
        ? currentConcrete.map(b => b.id === finalBlock.id ? finalBlock : b)
        : [finalBlock, ...currentConcrete];

      // Synchronize recurring anchor template if user created/edited a recurring anchor directly
      let updatedAnchors = prev.recurringAnchors;
      if (finalBlock.isRecurring && !isProjected) {
        const anchorTargetId = finalBlock.originAnchorId || finalBlock.id;
        const anchorIndex = prev.recurringAnchors.findIndex(a => a.id === anchorTargetId);
        const anchorRecord = { ...finalBlock, id: anchorTargetId, originAnchorId: undefined, status: 'planned', xpAwarded: false };
        if (anchorIndex >= 0) {
          updatedAnchors = prev.recurringAnchors.map(a => a.id === anchorTargetId ? anchorRecord : a);
        } else {
          updatedAnchors = [...prev.recurringAnchors, anchorRecord];
        }
      }

      // Sync linked task completion
      let updatedTasks = prev.tasks;
      if (finalBlock.status === 'completed' && prev.tasks) {
        updatedTasks = prev.tasks.map(t => {
          if (t.linkedBlockId === finalBlock.id || t.id === finalBlock.originTaskId) {
            return {
              ...t,
              stage: 'complete',
              completed: true,
              completedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            };
          }
          return t;
        });
      }

      return {
        ...applyScheduleForDate(prev, targetDate, updatedConcrete),
        recurringAnchors: updatedAnchors,
        tasks: updatedTasks,
        grove: updatedGrove
      };
    });

    if (awardedXpMsg) {
      showToast(awardedXpMsg);
    }
  };

  const handleToggleBlockStatus = (block, targetDate = selectedDate) => {
    const nextStatus = block.status === 'completed' ? 'planned' : 'completed';
    handleSaveBlock({ ...block, status: nextStatus }, targetDate);
  };

  const handleDeleteBlock = (blockId, targetDate = selectedDate) => {
    const effectiveList = getEffectiveScheduleForDate(
      targetDate,
      data.schedulesByDate,
      data.recurringAnchors,
      data.dismissedAnchorsByDate
    );
    const targetBlock = effectiveList.find(b => b.id === blockId);
    const previousConcrete = data.schedulesByDate?.[targetDate] || [];
    const previousDismissed = data.dismissedAnchorsByDate?.[targetDate] || [];

    setData(prev => {
      const currentConcrete = prev.schedulesByDate?.[targetDate] || [];
      const nextConcrete = currentConcrete.filter(b => b.id !== blockId);
      const nextDismissedByDate = { ...(prev.dismissedAnchorsByDate || {}) };

      if (targetBlock?.originAnchorId) {
        const existingDismissed = new Set(nextDismissedByDate[targetDate] || []);
        existingDismissed.add(targetBlock.originAnchorId);
        nextDismissedByDate[targetDate] = Array.from(existingDismissed);
      }

      return {
        ...applyScheduleForDate(prev, targetDate, nextConcrete),
        dismissedAnchorsByDate: nextDismissedByDate
      };
    });

    if (targetBlock) {
      showToast(`Removed "${targetBlock.title}"`, {
        tone: 'warn',
        onUndo: () => {
          setData(prev => ({
            ...applyScheduleForDate(prev, targetDate, previousConcrete),
            dismissedAnchorsByDate: {
              ...(prev.dismissedAnchorsByDate || {}),
              [targetDate]: previousDismissed
            }
          }));
        }
      });
    }
  };

  const handleDeleteAnchorTemplate = (anchorId) => {
    setData(prev => ({
      ...prev,
      recurringAnchors: prev.recurringAnchors.filter(a => a.id !== anchorId)
    }));
    showToast('Removed recurring anchor template.', { tone: 'warn' });
  };

  const handleRolloverYesterday = () => {
    if (unfinishedYesterdayBlocks.length === 0) return;
    const rolledBlocks = unfinishedYesterdayBlocks.map((b, idx) => ({
      ...b,
      id: `s-roll-${Date.now()}-${idx}`,
      rolledFromId: b.id,
      status: 'planned',
      xpAwarded: false
    }));

    setData(prev => {
      const todayConcrete = prev.schedulesByDate?.[todayKey] || [];
      return applyScheduleForDate(prev, todayKey, [...rolledBlocks, ...todayConcrete]);
    });
    setSelectedDate(todayKey);
    setRolloverDismissed(true);
    showToast(`Rolled over ${rolledBlocks.length} unfinished block(s) into Today.`);
  };

  const handleScheduleAssignment = (assignment) => {
    const newBlock = {
      id: `s-${Date.now()}`,
      time: '17:00',
      duration: assignment.estMinutes ? Math.min(120, assignment.estMinutes) : 60,
      title: `Study: ${assignment.title}`,
      type: 'study',
      category: 'Academic',
      status: 'planned'
    };

    setData(prev => {
      const currentList = prev.schedulesByDate?.[selectedDate] || [];
      return applyScheduleForDate(prev, selectedDate, [...currentList, newBlock]);
    });
    showToast(`Scheduled ${newBlock.duration}m block for "${assignment.title}".`);
    setCurrentView('runway');
  };

  const handleResolveOverdraft = (option) => {
    const audit = calculateDailyAudit(activeSchedule, data.user);
    if (audit.leakMinutes === 0) {
      showToast('Zero temporal leaks on this day.');
      return;
    }

    const previousConcrete = data.schedulesByDate?.[selectedDate] || [];
    setData(prev => {
      const dayList = prev.schedulesByDate?.[selectedDate] || [];
      return applyScheduleForDate(prev, selectedDate, dayList.filter(item => item.type !== 'leak'));
    });

    showToast(`Rebalanced ${audit.leakMinutes}m leak (${option}).`, {
      onUndo: () => {
        setData(prev => applyScheduleForDate(prev, selectedDate, previousConcrete));
      }
    });
  };

  // Task Pipeline Handlers
  const handleCreateTask = (newTask) => {
    setData(prev => ({
      ...prev,
      tasks: [newTask, ...(prev.tasks || [])]
    }));
  };

  const handleUpdateTask = (updatedTask) => {
    setData(prev => ({
      ...prev,
      tasks: (prev.tasks || []).map(t => t.id === updatedTask.id ? updatedTask : t)
    }));
  };

  const handleDeleteTask = (taskId) => {
    setData(prev => ({
      ...prev,
      tasks: (prev.tasks || []).filter(t => t.id !== taskId)
    }));
  };

  const handleAdvanceTaskStage = (taskId, newStage) => {
    setData(prev => ({
      ...prev,
      tasks: (prev.tasks || []).map(t => {
        if (t.id === taskId) {
          const isComplete = newStage === 'complete';
          return {
            ...t,
            stage: newStage,
            completed: isComplete,
            completedAt: isComplete ? new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : null
          };
        }
        return t;
      })
    }));
  };

  const handleWeaveTaskToRunway = (task) => {
    const now = new Date();
    const h = String(now.getHours()).padStart(2, '0');
    const m = String(Math.floor(now.getMinutes() / 5) * 5).padStart(2, '0');
    const defaultTime = `${h}:${m}`;

    const newBlockId = `s-${Date.now()}`;
    const blockDuration = task.estMinutes || 30;

    let type = 'study';
    if (task.category === 'Work') type = 'work';
    else if (task.category === 'Certification') type = 'cert';
    else if (task.category === 'Project') type = 'project';
    else if (task.category === 'Life') type = 'routine';

    const newBlock = {
      id: newBlockId,
      title: task.title,
      time: defaultTime,
      duration: blockDuration,
      type,
      category: task.category || 'Academic',
      isRecurring: false,
      hasBreak: false,
      status: 'planned',
      originTaskId: task.id
    };

    setData(prev => {
      const currentList = prev.schedulesByDate?.[selectedDate] || [];
      return {
        ...applyScheduleForDate(prev, selectedDate, [...currentList, newBlock]),
        tasks: (prev.tasks || []).map(t => t.id === task.id ? {
          ...t,
          stage: 'in_progress',
          linkedBlockId: newBlockId
        } : t)
      };
    });

    showToast(`Wove "${task.title}" (${blockDuration}m) onto runway.`);
    setCurrentView('runway');
  };

  // System / Engine Data Handlers
  const handleUpdateUser = (partialUser) => {
    setData(prev => {
      const nextUser = { ...prev.user, ...partialUser };
      const sleepBudget = Number(nextUser.sleepMinutesBudget ?? 480);
      nextUser.sleepMinutesBudget = sleepBudget;
      nextUser.wakingMinutesTarget = Math.max(0, 1440 - sleepBudget);
      return { ...prev, user: nextUser };
    });
  };

  const handleImportData = (rawParsed) => {
    if (!rawParsed || typeof rawParsed !== 'object') {
      showToast('Invalid backup file format.', { tone: 'warn' });
      return;
    }
    const migrated = migrateChronomancyData(rawParsed, initialData, todayKey);
    setData(migrated);
    showToast('Imported local JSON backup and synced schedules.');
  };

  const handleExportData = () => {
    const jsonStr = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `chronomancy_backup_${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    URL.revokeObjectURL(url);
    showToast('Exported local JSON backup.');
  };

  const handleStartBlankSlate = () => {
    const prevData = data;
    setData(createBlankSlateData(data.user, todayKey));
    setSelectedDate(todayKey);
    showToast('Cleared demo data for a blank slate.', {
      tone: 'warn',
      onUndo: () => setData(prevData)
    });
  };

  const handleResetData = () => {
    const prevData = data;
    setData(migrateChronomancyData(null, initialData, todayKey));
    setSelectedDate(todayKey);
    showToast('Reset workspace to demo seed state.', {
      tone: 'warn',
      onUndo: () => setData(prevData)
    });
  };

  const openComposer = (initialBlock = null, initialMode = 'schedule') => {
    setComposerState({ isOpen: true, initialBlock, initialMode });
  };

  // Format persistent focus bar display
  const activeFocusDisplay = (() => {
    if (!activeFocusSession) return null;
    const elapsedSecs = Math.floor(getFocusSessionElapsedMs(activeFocusSession, focusNowMs) / 1000);
    const targetSecs = (activeFocusSession.targetMinutes || 25) * 60;
    const secs = activeFocusSession.mode === 'countdown' ? Math.max(0, targetSecs - elapsedSecs) : elapsedSecs;
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    return h > 0
      ? `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
      : `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  })();

  return (
    <div className="app-shell">
      {/* Navigation (4-Tab Sidebar on Desktop, 4+1 Bottom Dock on Mobile, Unified Chronomancy System Window) */}
      <Navigation
        currentView={currentView}
        onNavigate={setCurrentView}
        theme={theme}
        onToggleTheme={toggleTheme}
        onSetTheme={setTheme}
        accent={accent}
        onSelectAccent={setAccent}
        data={{ ...data, runwaySchedule: todaySchedule }}
        isMobile={isMobile}
        timeFormat={timeFormat}
        onToggleTimeFormat={setTimeFormat}
        onUpdateUser={handleUpdateUser}
        onExportData={handleExportData}
        onImportData={handleImportData}
        onStartBlankSlate={handleStartBlankSlate}
        onResetData={handleResetData}
        onQuickAdd={() => openComposer(null, 'schedule')}
      />

      {/* Main Content Area */}
      <main className="app-main">
        {/* Persistent Global Active Focus Pill (visible across all views whenever timer is active) */}
        {activeFocusSession && (
          <div
            className="glass-card"
            style={{
              maxWidth: '1100px',
              margin: '0 auto 14px auto',
              padding: '10px 14px',
              border: '1px solid var(--color-leaf-primary)',
              background: 'var(--color-leaf-light)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '10px'
            }}
          >
            <button
              type="button"
              onClick={() => openComposer(null, 'focus')}
              style={{
                background: 'transparent',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                color: 'var(--text-main)',
                minWidth: 0
              }}
            >
              <Sprout size={16} color="var(--color-leaf-primary)" />
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '14px', fontWeight: '900', color: 'var(--color-leaf-primary)' }}>
                {activeFocusDisplay}
              </span>
              <span style={{ fontSize: '12px', fontWeight: '700', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {activeFocusSession.title}
              </span>
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <button
                type="button"
                onClick={handleToggleFocusSession}
                style={{
                  background: activeFocusSession.isRunning ? 'var(--color-sun-warm)' : 'var(--color-leaf-primary)',
                  color: '#000',
                  padding: '5px 10px',
                  borderRadius: '4px',
                  fontSize: '11px',
                  fontWeight: '800',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px'
                }}
              >
                {activeFocusSession.isRunning ? <Pause size={12} /> : <Play size={12} />}
                <span>{activeFocusSession.isRunning ? 'Pause' : 'Resume'}</span>
              </button>

              <button
                type="button"
                onClick={handleCompleteFocusSession}
                style={{
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--color-leaf-primary)',
                  color: 'var(--color-leaf-primary)',
                  padding: '5px 10px',
                  borderRadius: '4px',
                  fontSize: '11px',
                  fontWeight: '800',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px'
                }}
              >
                <Check size={12} />
                <span>Finish</span>
              </button>
            </div>
          </div>
        )}

        {currentView === 'runway' && (
          <RunwayView
            schedule={activeSchedule}
            schedulesByDate={data.schedulesByDate || {}}
            dismissedAnchorsByDate={data.dismissedAnchorsByDate || {}}
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
            recurringAnchors={data.recurringAnchors}
            academics={data.academics}
            certifications={data.certifications}
            tasks={data.tasks || []}
            user={data.user}
            timeFormat={timeFormat}
            latitude={data.user?.latitude ?? 37}
            isMobile={isPhone}
            unfinishedYesterdayCount={rolloverDismissed ? 0 : unfinishedYesterdayBlocks.length}
            onRolloverYesterday={handleRolloverYesterday}
            onDismissRollover={() => setRolloverDismissed(true)}
            onOpenComposer={openComposer}
            onToggleBlockStatus={handleToggleBlockStatus}
            onDeleteBlock={handleDeleteBlock}
            onDeleteAnchorTemplate={handleDeleteAnchorTemplate}
            onRebalanceLeak={() => handleResolveOverdraft('Rebalanced from free margin')}
          />
        )}

        {currentView === 'tasks' && (
          <TasksView
            tasks={data.tasks || []}
            schedule={activeSchedule}
            academics={data.academics}
            certifications={data.certifications}
            chillingProjects={data.chillingProjects}
            timeFormat={timeFormat}
            isMobile={isPhone}
            onCreateTask={handleCreateTask}
            onUpdateTask={handleUpdateTask}
            onDeleteTask={handleDeleteTask}
            onAdvanceStage={handleAdvanceTaskStage}
            onWeaveToRunway={handleWeaveTaskToRunway}
            onScheduleAssignment={handleScheduleAssignment}
            onNavigateToRunway={() => setCurrentView('runway')}
          />
        )}

        {currentView === 'grove' && (
          <GroveView
            grove={data.grove}
            activeFocusSession={activeFocusSession}
            focusNowMs={focusNowMs}
            onStartFocusSession={handleStartFocusSession}
            onToggleFocusSession={handleToggleFocusSession}
            onCompleteFocusSession={handleCompleteFocusSession}
            onAbandonFocusSession={handleAbandonFocusSession}
          />
        )}

        {currentView === 'audit' && (
          <AuditView
            schedule={activeSchedule}
            user={data.user}
            onResolveOverdraft={handleResolveOverdraft}
          />
        )}
      </main>

      {/* Unified Span Composer & Live Focus Modal */}
      <SpanComposerModal
        isOpen={composerState.isOpen}
        onClose={() => setComposerState(prev => ({ ...prev, isOpen: false }))}
        onSave={handleSaveBlock}
        onDelete={handleDeleteBlock}
        initialBlock={composerState.initialBlock}
        initialMode={composerState.initialMode}
        schedule={activeSchedule}
        user={data.user}
        timeFormat={timeFormat}
        activeFocusSession={activeFocusSession}
        onStartFocusSession={handleStartFocusSession}
        onToggleFocusSession={handleToggleFocusSession}
        onCompleteFocusSession={handleCompleteFocusSession}
        onAbandonFocusSession={handleAbandonFocusSession}
      />

      {/* Non-Blocking In-App Toast Banner with Undo */}
      {toast && (
        <div
          role="status"
          style={{
            position: 'fixed',
            bottom: isMobile ? 'calc(84px + env(safe-area-inset-bottom, 0px))' : '24px',
            right: isMobile ? '12px' : '28px',
            left: isMobile ? '12px' : 'auto',
            maxWidth: isMobile ? 'none' : '440px',
            zIndex: 2500,
            background: 'var(--bg-surface-elevated)',
            border: `1px solid ${toast.tone === 'warn' ? 'var(--color-sun-amber)' : 'var(--color-leaf-primary)'}`,
            borderRadius: 'var(--radius-md)',
            padding: '10px 14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            boxShadow: 'var(--shadow-md)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
            <CheckCircle2 size={16} color={toast.tone === 'warn' ? 'var(--color-sun-amber)' : 'var(--color-leaf-primary)'} style={{ flexShrink: 0 }} />
            <span style={{ fontSize: '12px', fontWeight: '700', color: 'var(--text-main)' }}>
              {toast.message}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
            {toast.onUndo && (
              <button
                type="button"
                onClick={() => {
                  toast.onUndo();
                  setToast(null);
                }}
                style={{
                  background: 'var(--color-leaf-light)',
                  border: '1px solid var(--color-leaf-border)',
                  color: 'var(--color-leaf-primary)',
                  padding: '4px 10px',
                  borderRadius: '4px',
                  fontSize: '11px',
                  fontWeight: '800',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  fontFamily: 'var(--font-mono)'
                }}
              >
                <RotateCcw size={11} />
                <span>{toast.undoLabel}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setToast(null)}
              style={{ background: 'transparent', color: 'var(--text-muted)', padding: '4px', display: 'flex', alignItems: 'center' }}
              aria-label="Dismiss notification"
            >
              <X size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
