// src/components/SpanComposerModal.jsx - Unified Span Composer, Gap Claimer & Live Focus Timer

import React, { useState, useEffect } from 'react';
import {
  X, Clock, Bus, Briefcase, Coffee, BookOpen, Laptop, Award,
  AlertOctagon, Trash2, Utensils, ShieldCheck, Zap, Play, Pause,
  Check, XOctagon, Sprout
} from 'lucide-react';
import { CircularClockPicker } from './CircularClockPicker';
import { calculateDurationBetween, computeEndTime, formatDisplayTime } from '../utils/timeUtils';
import { findUnallocatedDayGaps, getFocusSessionElapsedMs } from '../utils/chronomancyEngine';

export function SpanComposerModal({
  isOpen,
  onClose,
  onSave,
  onDelete,
  initialBlock,
  initialMode = 'schedule',
  schedule = [],
  user = { dailyCapacityMinutes: 1440, sleepMinutesBudget: 480 },
  timeFormat = '12h',
  activeFocusSession,
  onStartFocusSession,
  onToggleFocusSession,
  onCompleteFocusSession,
  onAbandonFocusSession
}) {
  const [composerTab, setComposerTab] = useState(initialMode); // 'schedule' | 'focus'

  // Schedule form state
  const [title, setTitle] = useState('');
  const [time, setTime] = useState('07:30');
  const [duration, setDuration] = useState(60);
  const [type, setType] = useState('study');
  const [category, setCategory] = useState('Academic');
  const [status, setStatus] = useState('planned');
  const [isRecurring, setIsRecurring] = useState(false);
  const [selectedDays, setSelectedDays] = useState(['Mon', 'Tue', 'Wed', 'Thu', 'Fri']);

  // Embedded Break / Lunch state
  const [hasBreak, setHasBreak] = useState(false);
  const [breakTitle, setBreakTitle] = useState('Protected Work Lunch');
  const [breakStart, setBreakStart] = useState('11:30');
  const [breakDuration, setBreakDuration] = useState(60);

  // Focus timer setup state (used when no global session is currently active)
  const [focusMode, setFocusMode] = useState('countdown'); // 'countdown' | 'stopwatch'
  const [focusTitle, setFocusTitle] = useState('Deep Focus Session');
  const [focusType, setFocusType] = useState('study');
  const [focusTargetMinutes, setFocusTargetMinutes] = useState(25);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!isOpen) return;
    setComposerTab(initialBlock?.id || initialBlock?.time ? 'schedule' : initialMode);

    const now = new Date();
    const defaultH = String(now.getHours()).padStart(2, '0');
    const defaultM = String(Math.floor(now.getMinutes() / 5) * 5).padStart(2, '0');

    setTitle(initialBlock?.title || '');
    setTime(initialBlock?.time || `${defaultH}:${defaultM}`);
    setDuration(initialBlock?.duration || 60);
    setType(initialBlock?.type || 'study');
    setCategory(initialBlock?.category || 'Academic');
    setStatus(initialBlock?.status || 'planned');
    setIsRecurring(initialBlock?.isRecurring ?? false);
    setSelectedDays(initialBlock?.days || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri']);
    setHasBreak(initialBlock?.hasBreak || false);
    setBreakTitle(initialBlock?.breakTitle || 'Protected Work Lunch');
    setBreakStart(initialBlock?.breakStart || '11:30');
    setBreakDuration(initialBlock?.breakDuration || 60);
  }, [isOpen, initialBlock, initialMode]);

  useEffect(() => {
    if (!isOpen || !activeFocusSession?.isRunning) return undefined;
    const t = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(t);
  }, [isOpen, activeFocusSession?.isRunning]);

  if (!isOpen) return null;

  const daysOfWeek = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const detectedGaps = !initialBlock?.id ? findUnallocatedDayGaps(schedule) : [];

  const presets = [
    { label: 'Deep Study', fullTitle: 'Deep Focus Study', type: 'study', category: 'Academic', duration: 45, hasBreak: false, icon: BookOpen },
    { label: 'Work Shift', fullTitle: 'Work Shift (9h + 1h Lunch)', type: 'work', category: 'Work', time: '07:30', duration: 540, hasBreak: true, breakTitle: 'Protected Work Lunch', breakStart: '11:30', breakDuration: 60, icon: Briefcase },
    { label: 'Coding Build', fullTitle: 'Architecture & Code Build', type: 'project', category: 'Project', duration: 60, hasBreak: false, icon: Laptop },
    { label: 'Commute', fullTitle: 'Transit Commute Buffer', type: 'friction', category: 'Commute', duration: 30, hasBreak: false, icon: Bus },
    { label: 'Cert Study', fullTitle: 'Certification Study Module', type: 'cert', category: 'Certification', duration: 45, hasBreak: false, icon: Award },
    { label: 'Meal / Rest', fullTitle: 'Midday Meal & Recovery', type: 'routine', category: 'Life', duration: 45, hasBreak: false, icon: Coffee },
    { label: 'Entropy Leak', fullTitle: 'Unbudgeted Attention Leak', type: 'leak', category: 'Leak', duration: 20, hasBreak: false, icon: AlertOctagon }
  ];

  const handleApplyPreset = (preset) => {
    setTitle(preset.fullTitle);
    setType(preset.type);
    setCategory(preset.category);
    if (preset.time) setTime(preset.time);
    setDuration(preset.duration);
    setHasBreak(Boolean(preset.hasBreak));
    if (preset.hasBreak) {
      setBreakTitle(preset.breakTitle);
      setBreakStart(preset.breakStart);
      setBreakDuration(preset.breakDuration);
    }
  };

  const handleClaimGap = (gap) => {
    setTime(gap.start);
    setDuration(gap.duration);
    if (!title.trim()) setTitle('Claimed Time Block');
  };

  const handleStartTimeChange = (newStart) => {
    setTime(newStart);
  };

  const handleEndTimeChange = (newEnd) => {
    const newDur = calculateDurationBetween(time, newEnd);
    setDuration(Math.max(5, newDur));
  };

  const toggleDay = (day) => {
    setSelectedDays(prev =>
      prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day]
    );
  };

  const endTime = computeEndTime(time, duration);
  const netActiveMinutes = (type === 'work' && hasBreak) ? Math.max(0, duration - breakDuration) : duration;
  const totalAllocatedMinutes = schedule.reduce((sum, b) => sum + (b.duration || 0), 0) + (user.sleepMinutesBudget ?? 480);
  const remainingMargin = Math.max(0, (user.dailyCapacityMinutes || 1440) - totalAllocatedMinutes);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    const breakActive = type === 'work' && hasBreak;

    onSave({
      ...(initialBlock || {}),
      id: initialBlock?.id || `s-${Date.now()}`,
      title: title.trim(),
      time,
      duration: Number(duration),
      type,
      category,
      isRecurring,
      days: isRecurring ? selectedDays : [],
      hasBreak: breakActive,
      breakTitle: breakActive ? breakTitle : undefined,
      breakStart: breakActive ? breakStart : undefined,
      breakDuration: breakActive ? Number(breakDuration) : 0,
      status
    });
    onClose();
  };

  // Focus timer computations
  const elapsedMs = activeFocusSession ? getFocusSessionElapsedMs(activeFocusSession, nowMs) : 0;
  const elapsedSecs = Math.floor(elapsedMs / 1000);
  const targetSecs = (activeFocusSession?.targetMinutes || focusTargetMinutes) * 60;
  const isCountdown = (activeFocusSession?.mode || focusMode) === 'countdown';
  const displaySecs = activeFocusSession
    ? (isCountdown ? Math.max(0, targetSecs - elapsedSecs) : elapsedSecs)
    : (focusMode === 'countdown' ? focusTargetMinutes * 60 : 0);

  const formatTimer = (secs) => {
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    if (h > 0) return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="glass-panel modal-sheet"
        style={{
          padding: '22px',
          display: 'flex',
          flexDirection: 'column',
          gap: '14px'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sheet-grab-handle" />

        {/* Modal Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
          <div>
            <h3 style={{ fontSize: '16px', fontWeight: '800', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Clock size={18} color="var(--color-leaf-primary)" />
              {initialBlock?.id ? 'EDIT HOROLOGICAL SPAN' : 'CONSTRUCT SPAN & FOCUS'}
            </h3>
            <p style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', marginTop: '2px' }}>
              {remainingMargin}m unallocated margin remaining today
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            style={{
              background: 'var(--bg-surface)',
              border: '1px solid var(--border-light)',
              color: 'var(--text-muted)',
              padding: '6px',
              borderRadius: 'var(--radius-sm)',
              display: 'flex',
              alignItems: 'center'
            }}
          >
            <X size={17} />
          </button>
        </div>

        {/* Mode Switcher (Schedule Span vs Live Focus) — hidden when editing an existing block */}
        {!initialBlock?.id && (
          <div
            className="mobile-full-width-tabs"
            style={{
              display: 'flex',
              gap: '4px',
              background: 'var(--bg-surface)',
              border: '1px solid var(--border-strong)',
              padding: '3px',
              borderRadius: 'var(--radius-sm)'
            }}
          >
            <button
              type="button"
              onClick={() => setComposerTab('schedule')}
              style={{
                flex: 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                padding: '7px 10px',
                borderRadius: '4px',
                fontSize: '11px',
                fontWeight: '800',
                background: composerTab === 'schedule' ? 'var(--color-leaf-primary)' : 'transparent',
                color: composerTab === 'schedule' ? '#000' : 'var(--text-muted)'
              }}
            >
              <Zap size={13} />
              <span>Schedule Span</span>
            </button>

            <button
              type="button"
              onClick={() => setComposerTab('focus')}
              style={{
                flex: 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                padding: '7px 10px',
                borderRadius: '4px',
                fontSize: '11px',
                fontWeight: '800',
                background: composerTab === 'focus' ? 'var(--color-leaf-primary)' : 'transparent',
                color: composerTab === 'focus' ? '#000' : 'var(--text-muted)'
              }}
            >
              <Play size={13} />
              <span>Live Focus {activeFocusSession ? '(Active)' : ''}</span>
            </button>
          </div>
        )}

        {/* TAB 1: SCHEDULE SPAN */}
        {composerTab === 'schedule' && (
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {/* Unaccounted Day Gaps (Quick Claim) */}
            {detectedGaps.length > 0 && (
              <div>
                <label style={{ fontSize: '10px', fontWeight: '800', color: 'var(--color-sun-amber)', fontFamily: 'var(--font-mono)', display: 'block', marginBottom: '6px' }}>
                  CLAIM UNACCOUNTED DAY GAPS
                </label>
                <div className="scroll-tabs">
                  {detectedGaps.map((gap, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleClaimGap(gap)}
                      style={{
                        background: 'var(--color-sun-light)',
                        border: '1px solid var(--color-sun-amber)',
                        color: 'var(--color-sun-warm)',
                        padding: '5px 9px',
                        borderRadius: 'var(--radius-sm)',
                        fontSize: '10px',
                        fontWeight: '800',
                        fontFamily: 'var(--font-mono)'
                      }}
                    >
                      {formatDisplayTime(gap.start, timeFormat)} ({gap.duration}m)
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Quick Presets */}
            <div>
              <label style={{ fontSize: '10px', fontWeight: '800', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', display: 'block', marginBottom: '6px' }}>
                ONE-TAP PRESETS
              </label>
              <div className="scroll-tabs">
                {presets.map((p) => {
                  const { icon: PresetIcon } = p;
                  return (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => handleApplyPreset(p)}
                      style={{
                        background: 'var(--bg-surface)',
                        border: '1px solid var(--border-light)',
                        color: 'var(--text-main)',
                        padding: '5px 10px',
                        borderRadius: 'var(--radius-sm)',
                        fontSize: '11px',
                        fontWeight: '600',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '5px'
                      }}
                    >
                      <PresetIcon size={12} color="var(--color-leaf-primary)" />
                      <span>{p.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Block Title */}
            <div>
              <label style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-main)', display: 'block', marginBottom: '4px' }}>
                Block Name
              </label>
              <input
                type="text"
                required
                placeholder="e.g. CS 301 Problem Set, Work Shift, Commute"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border-strong)',
                  background: 'var(--bg-surface)',
                  color: 'var(--text-main)',
                  fontSize: '13px',
                  fontWeight: '600'
                }}
              />
            </div>

            {/* Start Time & End Time Circular Pickers */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <CircularClockPicker
                label="Start Time"
                value={time}
                timeFormat={timeFormat}
                onChange={handleStartTimeChange}
              />
              <CircularClockPicker
                label="End Time"
                value={endTime}
                timeFormat={timeFormat}
                onChange={handleEndTimeChange}
              />
            </div>

            {/* Duration Steppers */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px', flexWrap: 'wrap', gap: '4px' }}>
                <span style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-main)' }}>
                  Span Duration: {Math.floor(duration / 60)}h {duration % 60}m ({duration}m)
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <button
                    type="button"
                    onClick={() => setDuration(prev => Math.max(5, prev - 5))}
                    style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-light)', color: 'var(--text-main)', padding: '3px 7px', borderRadius: '4px', fontSize: '10px', fontWeight: '800' }}
                  >
                    -5m
                  </button>
                  <input
                    type="number"
                    min="1"
                    max="1440"
                    value={duration}
                    onChange={(e) => setDuration(Math.max(1, Number(e.target.value)))}
                    style={{ width: '54px', padding: '3px 4px', borderRadius: '4px', border: '1px solid var(--border-light)', background: 'var(--bg-surface)', color: 'var(--text-main)', fontSize: '11px', fontFamily: 'var(--font-mono)', textAlign: 'center' }}
                  />
                  <button
                    type="button"
                    onClick={() => setDuration(prev => Math.min(1440, prev + 5))}
                    style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-light)', color: 'var(--text-main)', padding: '3px 7px', borderRadius: '4px', fontSize: '10px', fontWeight: '800' }}
                  >
                    +5m
                  </button>
                </div>
              </div>

              <div className="scroll-tabs">
                {[15, 25, 30, 45, 60, 90, 120, 240, 540].map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => setDuration(mins)}
                    style={{
                      background: duration === mins ? 'var(--color-leaf-primary)' : 'var(--bg-surface)',
                      color: duration === mins ? '#000' : 'var(--text-muted)',
                      border: '1px solid var(--border-light)',
                      padding: '4px 8px',
                      borderRadius: '4px',
                      fontSize: '10px',
                      fontWeight: '700',
                      fontFamily: 'var(--font-mono)'
                    }}
                  >
                    {mins >= 60 ? `${mins / 60}h` : `${mins}m`}
                  </button>
                ))}
              </div>
            </div>

            {/* Category Selector */}
            <div>
              <label style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-main)', display: 'block', marginBottom: '4px' }}>
                Category & Behavior
              </label>
              <select
                value={type}
                onChange={(e) => {
                  const newType = e.target.value;
                  setType(newType);
                  const catMap = {
                    work: 'Work',
                    friction: 'Commute',
                    routine: 'Life',
                    study: 'Academic',
                    project: 'Project',
                    cert: 'Certification',
                    leak: 'Leak'
                  };
                  setCategory(catMap[newType] || 'Life');
                  setHasBreak(newType === 'work');
                }}
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border-light)',
                  background: 'var(--bg-surface)',
                  color: 'var(--text-main)',
                  fontSize: '12px'
                }}
              >
                <option value="study">Academic Study / Lecture (INT XP)</option>
                <option value="project">Project Coding Build (DEX XP)</option>
                <option value="cert">Certification Study (WIS XP)</option>
                <option value="work">Work Shift (Optional embedded break)</option>
                <option value="friction">Friction / Commute Buffer</option>
                <option value="routine">Routine / Biological (Lunch, prep, meals)</option>
                <option value="leak">Temporal Entropy Leak (Overdraft)</option>
              </select>
            </div>

            {/* Internal Break Deduction (Work Shift only) */}
            {type === 'work' && (
              <div className="glass-card" style={{ padding: '12px', border: hasBreak ? '1px solid var(--color-leaf-primary)' : '1px solid var(--border-light)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                  <div>
                    <div style={{ fontSize: '12px', fontWeight: '800', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Utensils size={14} color="var(--color-leaf-primary)" />
                      Embedded Lunch / Break Carve-Out
                    </div>
                    <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
                      Carves personal break from gross shift span without overlap
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={hasBreak}
                    onChange={(e) => setHasBreak(e.target.checked)}
                    style={{ width: '16px', height: '16px', accentColor: 'var(--color-leaf-primary)' }}
                  />
                </div>

                {hasBreak && (
                  <div style={{ marginTop: '10px', paddingTop: '10px', borderTop: '1px dashed var(--border-light)', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                      <CircularClockPicker
                        label="Break Start"
                        value={breakStart}
                        timeFormat={timeFormat}
                        onChange={(newBStart) => setBreakStart(newBStart)}
                      />
                      <div>
                        <label style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-main)', display: 'block', marginBottom: '4px' }}>
                          Break (Min)
                        </label>
                        <input
                          type="number"
                          step="5"
                          value={breakDuration}
                          onChange={(e) => setBreakDuration(Number(e.target.value))}
                          style={{ width: '100%', padding: '9px 12px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-light)', background: 'var(--bg-surface)', color: 'var(--text-main)', fontSize: '13px', fontFamily: 'var(--font-mono)' }}
                        />
                      </div>
                    </div>

                    <div style={{ background: 'var(--color-leaf-light)', padding: '7px 10px', borderRadius: 'var(--radius-sm)', fontSize: '11px', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '4px', fontFamily: 'var(--font-mono)' }}>
                      <span style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <ShieldCheck size={13} color="var(--color-leaf-primary)" />
                        Net Split:
                      </span>
                      <span style={{ fontWeight: '800', color: 'var(--color-leaf-primary)' }}>
                        {netActiveMinutes}m Net + {breakDuration}m Break
                      </span>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Repeating Anchor Days */}
            <div className="glass-card" style={{ padding: '12px', border: '1px solid var(--border-light)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                <div>
                  <div style={{ fontSize: '12px', fontWeight: '700', color: 'var(--text-main)' }}>
                    Repeating Anchor Routine
                  </div>
                  <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
                    Auto-projects onto selected weekdays on Day, Week & Month views
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={isRecurring}
                  onChange={(e) => setIsRecurring(e.target.checked)}
                  style={{ width: '16px', height: '16px', accentColor: 'var(--color-leaf-primary)' }}
                />
              </div>

              {isRecurring && (
                <div style={{ marginTop: '10px', paddingTop: '10px', borderTop: '1px dashed var(--border-light)', display: 'flex', gap: '4px' }}>
                  {daysOfWeek.map((day) => {
                    const isSelected = selectedDays.includes(day);
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => toggleDay(day)}
                        style={{
                          flex: 1,
                          padding: '8px 0',
                          borderRadius: '4px',
                          background: isSelected ? 'var(--color-leaf-primary)' : 'var(--bg-surface)',
                          color: isSelected ? '#000' : 'var(--text-muted)',
                          border: '1px solid var(--border-light)',
                          fontSize: '10px',
                          fontWeight: '800'
                        }}
                      >
                        {day}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Execution Status Selector (when editing) */}
            {initialBlock?.id && (
              <div>
                <label style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-main)', display: 'block', marginBottom: '4px' }}>
                  Execution Status
                </label>
                <div style={{ display: 'flex', gap: '6px' }}>
                  {[
                    { id: 'planned', label: 'Planned' },
                    { id: 'active', label: 'Active Focus' },
                    { id: 'completed', label: 'Completed' }
                  ].map(st => {
                    const active = status === st.id;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setStatus(st.id)}
                        style={{
                          flex: 1,
                          padding: '7px 8px',
                          borderRadius: 'var(--radius-sm)',
                          background: active ? 'var(--color-leaf-primary)' : 'var(--bg-surface)',
                          color: active ? '#000' : 'var(--text-muted)',
                          border: '1px solid var(--border-light)',
                          fontSize: '11px',
                          fontWeight: '800'
                        }}
                      >
                        {st.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '4px' }}>
              {initialBlock?.id && onDelete ? (
                <button
                  type="button"
                  onClick={() => {
                    onDelete(initialBlock.id);
                    onClose();
                  }}
                  style={{
                    background: 'var(--color-leak-bg)',
                    border: '1px solid var(--color-leak-border)',
                    color: 'var(--color-leak-rust)',
                    padding: '8px 12px',
                    borderRadius: 'var(--radius-sm)',
                    fontSize: '11px',
                    fontWeight: '700',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px'
                  }}
                >
                  <Trash2 size={13} />
                  Delete
                </button>
              ) : <div />}

              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  type="button"
                  onClick={onClose}
                  style={{ background: 'transparent', color: 'var(--text-muted)', padding: '8px 14px', borderRadius: 'var(--radius-sm)', fontSize: '12px', fontWeight: '600' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{ background: 'var(--color-leaf-primary)', color: '#000', padding: '8px 18px', borderRadius: 'var(--radius-sm)', fontSize: '12px', fontWeight: '800' }}
                >
                  {initialBlock?.id ? 'Save Changes' : 'Weave into Runway'}
                </button>
              </div>
            </div>
          </form>
        )}

        {/* TAB 2: UNIFIED LIVE FOCUS TIMER (PERSISTENT ACROSS VIEWS) */}
        {composerTab === 'focus' && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px', paddingTop: '6px' }}>
            {!activeFocusSession && (
              <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ display: 'flex', gap: '6px' }}>
                  {[
                    { id: 'countdown', label: 'Specimen Countdown' },
                    { id: 'stopwatch', label: 'Open Chronometer' }
                  ].map(m => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setFocusMode(m.id)}
                      style={{
                        flex: 1,
                        padding: '7px 10px',
                        borderRadius: 'var(--radius-sm)',
                        background: focusMode === m.id ? 'var(--color-leaf-light)' : 'var(--bg-surface)',
                        border: focusMode === m.id ? '1px solid var(--color-leaf-primary)' : '1px solid var(--border-light)',
                        color: focusMode === m.id ? 'var(--color-leaf-primary)' : 'var(--text-muted)',
                        fontSize: '11px',
                        fontWeight: '800'
                      }}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '8px' }}>
                  <input
                    type="text"
                    value={focusTitle}
                    onChange={(e) => setFocusTitle(e.target.value)}
                    placeholder="Focus session title..."
                    style={{ padding: '8px 12px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-strong)', background: 'var(--bg-surface)', color: 'var(--text-main)', fontSize: '12px', fontWeight: '600' }}
                  />
                  <select
                    value={focusType}
                    onChange={(e) => setFocusType(e.target.value)}
                    style={{ padding: '8px 10px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-strong)', background: 'var(--bg-surface)', color: 'var(--text-main)', fontSize: '11px', fontWeight: '700' }}
                  >
                    <option value="study">Study (INT)</option>
                    <option value="project">Code (DEX)</option>
                    <option value="cert">Cert (WIS)</option>
                  </select>
                </div>

                {focusMode === 'countdown' && (
                  <div style={{ display: 'flex', gap: '6px' }}>
                    {[15, 25, 50, 90].map(m => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setFocusTargetMinutes(m)}
                        style={{
                          flex: 1,
                          padding: '6px',
                          borderRadius: '4px',
                          background: focusTargetMinutes === m ? 'var(--color-sun-amber)' : 'var(--bg-surface)',
                          color: focusTargetMinutes === m ? '#000' : 'var(--text-muted)',
                          border: '1px solid var(--border-light)',
                          fontSize: '11px',
                          fontWeight: '800',
                          fontFamily: 'var(--font-mono)'
                        }}
                      >
                        {m}m
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* OLED Focus Dial */}
            <div className="chronometer-dial" style={{
              width: '200px',
              height: '200px',
              borderRadius: '50%',
              background: 'var(--bg-surface)',
              border: activeFocusSession?.isRunning ? '3px solid var(--color-leaf-primary)' : '2px solid var(--border-strong)',
              boxShadow: activeFocusSession?.isRunning ? 'var(--shadow-glow-leaf)' : 'none',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              textAlign: 'center',
              padding: '16px'
            }}>
              <Sprout size={18} color="var(--color-leaf-primary)" style={{ marginBottom: '6px' }} />
              <div style={{ fontSize: '34px', fontWeight: '900', fontFamily: 'var(--font-mono)', color: activeFocusSession?.isRunning ? 'var(--color-leaf-primary)' : 'var(--text-main)' }}>
                {formatTimer(displaySecs)}
              </div>
              <div style={{ fontSize: '10px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', marginTop: '4px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '160px' }}>
                {activeFocusSession ? activeFocusSession.title : focusTitle}
              </div>
            </div>

            {/* Focus Controls */}
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', justifyContent: 'center', width: '100%' }}>
              {!activeFocusSession ? (
                <button
                  type="button"
                  onClick={() => onStartFocusSession && onStartFocusSession({
                    title: focusTitle.trim() || 'Focused Flow Session',
                    type: focusType,
                    mode: focusMode,
                    targetMinutes: focusTargetMinutes
                  })}
                  style={{
                    flex: 1,
                    background: 'var(--color-leaf-primary)',
                    color: '#000',
                    padding: '10px 18px',
                    borderRadius: 'var(--radius-sm)',
                    fontSize: '12px',
                    fontWeight: '800',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px'
                  }}
                >
                  <Play size={14} />
                  <span>Start Persistent Focus</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={onToggleFocusSession}
                    style={{
                      background: activeFocusSession.isRunning ? 'var(--color-sun-warm)' : 'var(--color-leaf-primary)',
                      color: '#000',
                      padding: '9px 14px',
                      borderRadius: 'var(--radius-sm)',
                      fontSize: '11px',
                      fontWeight: '800',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '5px'
                    }}
                  >
                    {activeFocusSession.isRunning ? <Pause size={13} /> : <Play size={13} />}
                    <span>{activeFocusSession.isRunning ? 'Pause' : 'Resume'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onCompleteFocusSession && onCompleteFocusSession();
                      onClose();
                    }}
                    style={{
                      background: 'var(--bg-surface)',
                      border: '1px solid var(--color-leaf-primary)',
                      color: 'var(--color-leaf-primary)',
                      padding: '9px 14px',
                      borderRadius: 'var(--radius-sm)',
                      fontSize: '11px',
                      fontWeight: '800',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '5px'
                    }}
                  >
                    <Check size={13} />
                    <span>Complete & Weave</span>
                  </button>

                  <button
                    type="button"
                    onClick={onAbandonFocusSession}
                    style={{
                      background: 'var(--color-leak-bg)',
                      border: '1px solid var(--color-leak-border)',
                      color: 'var(--color-leak-rust)',
                      padding: '9px 12px',
                      borderRadius: 'var(--radius-sm)',
                      fontSize: '11px',
                      fontWeight: '800',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px'
                    }}
                  >
                    <XOctagon size={13} />
                    <span>Abandon</span>
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
