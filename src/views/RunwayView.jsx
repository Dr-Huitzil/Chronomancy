// src/views/RunwayView.jsx - Tactical Runway (Day, Week, Month) with Collision Alerts, Rollover & One-Tap Completion

import React, { useState } from 'react';
import {
  Clock, PlusCircle, Bus, BookOpen, Footprints, Laptop, Award,
  AlertOctagon, Sun, Coffee, Edit3, Trash2, Repeat, CheckCircle2, Circle,
  Briefcase, Calendar, Utensils, CalendarDays, LayoutList, ChevronLeft, ChevronRight,
  AlertTriangle, ArrowRightCircle
} from 'lucide-react';
import { WeeklyAnchorMatrix } from '../components/WeeklyAnchorMatrix';
import { WeekCalendarView } from './runway/WeekCalendarView';
import { MonthCalendarView } from './runway/MonthCalendarView';
import { DayTimelineGrid } from './runway/DayTimelineGrid';
import { CircadianArc } from '../components/CircadianArc';
import { formatDisplayTime } from '../utils/timeUtils';
import {
  getDateKey,
  parseDateKey,
  detectScheduleCollisions,
  calculateDailyAudit
} from '../utils/chronomancyEngine';

export function RunwayView({
  schedule = [],
  schedulesByDate = {},
  dismissedAnchorsByDate = {},
  selectedDate = getDateKey(),
  onSelectDate,
  recurringAnchors = [],
  academics = [],
  certifications = [],
  tasks = [],
  user = {},
  timeFormat = '12h',
  latitude = 37,
  isMobile = false,
  unfinishedYesterdayCount = 0,
  onRolloverYesterday,
  onDismissRollover,
  onOpenComposer,
  onToggleBlockStatus,
  onDeleteBlock,
  onDeleteAnchorTemplate,
  onRebalanceLeak
}) {
  const [viewMode, setViewMode] = useState('day'); // 'day' | 'week' | 'month'
  const [filterType, setFilterType] = useState('all');
  const [activeItem, setActiveItem] = useState(null);
  const [showWeeklyMatrix, setShowWeeklyMatrix] = useState(false);
  const [dayLayoutMode, setDayLayoutMode] = useState('grid');

  const todayKey = getDateKey();
  const isSelectedToday = selectedDate === todayKey;

  const shiftSelectedDate = (deltaDays) => {
    if (!onSelectDate) return;
    const d = parseDateKey(selectedDate);
    d.setDate(d.getDate() + deltaDays);
    onSelectDate(getDateKey(d));
  };

  const formattedDateLabel = parseDateKey(selectedDate).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric'
  });

  const handleAddAtTime = (clickedTime) => {
    onOpenComposer(
      {
        time: clickedTime,
        duration: 60,
        title: '',
        type: 'study',
        category: 'Academic',
        isRecurring: false,
        hasBreak: false
      },
      'schedule'
    );
  };

  const filteredSchedule = schedule.filter(block => {
    if (filterType === 'all') return true;
    if (filterType === 'friction') return block.type === 'friction';
    if (filterType === 'focus') return block.type === 'study' || block.type === 'project' || block.type === 'cert';
    if (filterType === 'work') return block.type === 'work';
    if (filterType === 'leak') return block.type === 'leak';
    return true;
  });

  const { collidingIds, collisions } = detectScheduleCollisions(schedule);
  const audit = calculateDailyAudit(schedule, user);

  const getBlockIcon = (block) => {
    if (block.type === 'work') return <Briefcase size={16} />;
    if (block.type === 'friction') {
      return block.title.toLowerCase().includes('commute') ? <Bus size={16} /> : <Footprints size={16} />;
    }
    if (block.type === 'leak') return <AlertOctagon size={16} />;
    if (block.type === 'project') return <Laptop size={16} />;
    if (block.type === 'cert') return <Award size={16} />;
    if (block.title.toLowerCase().includes('sunlight') || block.title.toLowerCase().includes('morning')) return <Sun size={16} />;
    if (block.title.toLowerCase().includes('meal') || block.title.toLowerCase().includes('lunch')) return <Coffee size={16} />;
    return <BookOpen size={16} />;
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px', maxWidth: '1100px', margin: '0 auto', width: '100%' }}>
      
      {/* View Header Bar */}
      <div className="glass-panel view-header-panel" style={{ padding: '20px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h2 style={{ fontSize: isMobile ? '17px' : '20px', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Clock size={isMobile ? 18 : 22} color="var(--color-leaf-primary)" />
            THE WEAVE OF MORTALITY
          </h2>
          {!isMobile && (
            <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
              Chronological time execution: Day Runway, Week Grid & Month Horizon
            </p>
          )}
        </div>

        {/* Real-time Astronomical Circadian & Lunar Arc HUD (Desktop - mobile uses top bar/drawer) */}
        {!isMobile && <CircadianArc timeFormat={timeFormat} latitude={latitude} />}

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', width: isMobile ? '100%' : 'auto' }}>
          {/* Calendar View Mode Switcher: Day | Week | Month */}
          <div className="mobile-full-width-tabs" style={{ display: 'flex', gap: '3px', background: 'var(--bg-surface-elevated)', border: '1px solid var(--border-strong)', padding: '3px', borderRadius: 'var(--radius-sm)' }}>
            {[
              { id: 'day', label: 'Day', Icon: Clock },
              { id: 'week', label: 'Week', Icon: Calendar },
              { id: 'month', label: 'Month', Icon: CalendarDays }
            ].map(vm => {
              const { Icon } = vm;
              const isSelected = viewMode === vm.id;
              return (
                <button
                  key={vm.id}
                  onClick={() => setViewMode(vm.id)}
                  style={{
                    background: isSelected ? 'var(--color-leaf-primary)' : 'transparent',
                    color: isSelected ? '#000' : 'var(--text-main)',
                    padding: isMobile ? '7px 8px' : '5px 12px',
                    borderRadius: '4px',
                    fontSize: '11px',
                    fontWeight: '800',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px'
                  }}
                >
                  <Icon size={12} strokeWidth={isSelected ? 2.5 : 2} />
                  <span>{vm.label}</span>
                </button>
              );
            })}
          </div>

          <button
            onClick={() => setShowWeeklyMatrix(prev => !prev)}
            style={{
              background: showWeeklyMatrix ? 'var(--color-leaf-primary)' : 'var(--bg-surface-elevated)',
              color: showWeeklyMatrix ? '#000' : 'var(--text-main)',
              border: '1px solid var(--border-strong)',
              padding: isMobile ? '8px 10px' : '7px 12px',
              borderRadius: 'var(--radius-sm)',
              fontSize: '11px',
              fontWeight: '800',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              flex: isMobile ? 1 : 'initial'
            }}
          >
            <Repeat size={14} />
            <span>{isMobile ? 'ANCHORS' : 'ANCHOR TEMPLATES'}</span>
          </button>

          <button
            onClick={() => onOpenComposer(null, 'schedule')}
            style={{
              background: 'var(--color-leaf-primary)',
              color: '#000',
              padding: isMobile ? '8px 12px' : '7px 16px',
              borderRadius: 'var(--radius-sm)',
              fontSize: '12px',
              fontWeight: '800',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              flex: isMobile ? 1 : 'initial'
            }}
          >
            <PlusCircle size={15} strokeWidth={2.5} />
            <span>{isMobile ? 'New Span' : 'Construct Span'}</span>
          </button>
        </div>
      </div>

      {/* Yesterday Unfinished Rollover Prompt */}
      {unfinishedYesterdayCount > 0 && (
        <div
          className="glass-card"
          style={{
            padding: '12px 16px',
            border: '1px solid var(--color-leaf-border)',
            background: 'var(--color-leaf-light)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '10px'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <ArrowRightCircle size={16} color="var(--color-leaf-primary)" />
            <span style={{ fontSize: '12px', fontWeight: '700', color: 'var(--text-main)' }}>
              {unfinishedYesterdayCount} unfinished focus block(s) from yesterday
            </span>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              type="button"
              onClick={onDismissRollover}
              style={{ background: 'transparent', color: 'var(--text-muted)', fontSize: '11px', fontWeight: '700', padding: '5px 8px' }}
            >
              Dismiss
            </button>
            <button
              type="button"
              onClick={onRolloverYesterday}
              style={{
                background: 'var(--color-leaf-primary)',
                color: '#000',
                padding: '6px 12px',
                borderRadius: 'var(--radius-sm)',
                fontSize: '11px',
                fontWeight: '800'
              }}
            >
              Roll Over to Today
            </button>
          </div>
        </div>
      )}

      {/* Collision / Over-Capacity Warnings */}
      {(collisions.length > 0 || audit.overCapacityMinutes > 0) && (
        <div
          className="glass-card"
          style={{
            padding: '10px 14px',
            border: '1px solid var(--color-sun-amber)',
            background: 'var(--color-sun-light)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '8px',
            fontSize: '11px'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--color-sun-warm)', fontWeight: '800' }}>
            <AlertTriangle size={15} />
            <span>
              {audit.overCapacityMinutes > 0
                ? `Capacity Overdraft: ${audit.overCapacityMinutes}m over 1,440m daily budget.`
                : `${collisions.length} schedule overlap(s) detected (${collisions[0].aTitle} & ${collisions[0].bTitle}).`}
            </span>
          </div>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--text-muted)' }}>
            Tap highlighted block to adjust
          </span>
        </div>
      )}

      {/* Weekly Anchor Matrix Dropdown */}
      {showWeeklyMatrix && (
        <WeeklyAnchorMatrix
          anchors={recurringAnchors}
          timeFormat={timeFormat}
          onEditAnchor={(anchor) => onOpenComposer(anchor, 'schedule')}
          onDeleteAnchor={onDeleteAnchorTemplate}
          onAddAnchor={() => onOpenComposer({
            title: 'Work Shift',
            type: 'work',
            category: 'Work',
            time: '07:30',
            duration: 540,
            hasBreak: true,
            breakTitle: 'Midday Lunch',
            breakStart: '11:30',
            breakDuration: 60,
            isRecurring: true,
            days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri']
          }, 'schedule')}
        />
      )}

      {/* VIEWPORT 1: DAY VIEW */}
      {viewMode === 'day' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
            <div className="scroll-tabs" style={{ background: 'var(--color-leaf-light)', padding: '3px', borderRadius: 'var(--radius-sm)' }}>
              {[
                { id: 'all', label: 'All Weaves' },
                { id: 'focus', label: 'Study & Projects' },
                { id: 'work', label: 'Work Shifts' },
                { id: 'friction', label: 'Commute Buffers' },
                { id: 'leak', label: 'Entropy Leaks' }
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setFilterType(tab.id)}
                  style={{
                    background: filterType === tab.id ? 'var(--color-leaf-primary)' : 'transparent',
                    color: filterType === tab.id ? '#000' : 'var(--text-main)',
                    padding: '6px 12px',
                    borderRadius: '6px',
                    fontSize: '11px',
                    fontWeight: '700'
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: isMobile ? 'space-between' : 'flex-end', gap: '8px', width: isMobile ? '100%' : 'auto', flexWrap: 'wrap' }}>
              {onSelectDate && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '3px', background: 'var(--bg-surface-elevated)', border: '1px solid var(--border-light)', padding: '2px 4px', borderRadius: '4px' }}>
                  <button
                    type="button"
                    onClick={() => shiftSelectedDate(-1)}
                    style={{ background: 'transparent', color: 'var(--text-muted)', padding: '3px', display: 'flex' }}
                    title="Previous Day"
                  >
                    <ChevronLeft size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectDate(todayKey)}
                    style={{
                      background: isSelectedToday ? 'var(--color-leaf-light)' : 'transparent',
                      color: isSelectedToday ? 'var(--color-leaf-primary)' : 'var(--text-main)',
                      padding: '2px 6px',
                      borderRadius: '3px',
                      fontSize: '10px',
                      fontWeight: '800',
                      fontFamily: 'var(--font-mono)'
                    }}
                  >
                    {isSelectedToday ? `Today (${formattedDateLabel})` : formattedDateLabel}
                  </button>
                  <button
                    type="button"
                    onClick={() => shiftSelectedDate(1)}
                    style={{ background: 'transparent', color: 'var(--text-muted)', padding: '3px', display: 'flex' }}
                    title="Next Day"
                  >
                    <ChevronRight size={13} />
                  </button>
                </div>
              )}

              <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                {filteredSchedule.length} blocks
              </span>

              <div style={{ display: 'flex', gap: '2px', background: 'var(--bg-surface-elevated)', border: '1px solid var(--border-light)', padding: '2px', borderRadius: '4px' }}>
                <button
                  type="button"
                  onClick={() => setDayLayoutMode('grid')}
                  style={{
                    background: dayLayoutMode === 'grid' ? 'var(--color-leaf-primary)' : 'transparent',
                    color: dayLayoutMode === 'grid' ? '#000' : 'var(--text-muted)',
                    padding: '5px 10px',
                    borderRadius: '3px',
                    fontSize: '11px',
                    fontWeight: '800',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px'
                  }}
                >
                  <Clock size={12} strokeWidth={dayLayoutMode === 'grid' ? 2.5 : 2} />
                  <span>{isMobile ? 'Grid' : 'Proportional Grid'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setDayLayoutMode('list')}
                  style={{
                    background: dayLayoutMode === 'list' ? 'var(--color-leaf-primary)' : 'transparent',
                    color: dayLayoutMode === 'list' ? '#000' : 'var(--text-muted)',
                    padding: '5px 10px',
                    borderRadius: '3px',
                    fontSize: '11px',
                    fontWeight: '800',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px'
                  }}
                >
                  <LayoutList size={12} strokeWidth={dayLayoutMode === 'list' ? 2.5 : 2} />
                  <span>{isMobile ? 'List' : 'Compact List'}</span>
                </button>
              </div>
            </div>
          </div>

          {dayLayoutMode === 'grid' ? (
            <DayTimelineGrid
              schedule={filteredSchedule}
              timeFormat={timeFormat}
              latitude={latitude}
              collidingIds={collidingIds}
              isMobile={isMobile}
              onEditBlock={(block) => onOpenComposer(block, 'schedule')}
              onToggleBlockStatus={onToggleBlockStatus}
              onDeleteBlock={onDeleteBlock}
              onAddBlockAtTime={handleAddAtTime}
            />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {filteredSchedule.length === 0 ? (
                <div className="glass-panel" style={{ padding: '28px', textAlign: 'center', color: 'var(--text-dim)', fontSize: '12px' }}>
                  No matching blocks on this runway. Tap Construct Span to add one.
                </div>
              ) : (
                filteredSchedule.map((block) => {
                  const isFriction = block.type === 'friction';
                  const isLeak = block.type === 'leak';
                  const isWork = block.type === 'work';
                  const hasBreak = block.hasBreak;
                  const isCompleted = block.status === 'completed';
                  const isColliding = collidingIds.has(block.id);
                  const isActive = activeItem === block.id;
                  const netLaborMinutes = hasBreak ? (block.duration - block.breakDuration) : block.duration;

                  let badgeColor = 'var(--color-leaf-primary)';
                  let badgeBg = 'var(--color-leaf-light)';
                  if (isWork) { badgeColor = 'var(--color-sun-warm)'; badgeBg = 'var(--color-sun-light)'; }
                  else if (isFriction) { badgeColor = 'var(--color-transit-terracotta)'; badgeBg = 'var(--color-transit-bg)'; }
                  else if (isLeak) { badgeColor = 'var(--color-leak-rust)'; badgeBg = 'var(--color-leak-bg)'; }
                  else if (block.type === 'project') { badgeColor = '#22c55e'; badgeBg = 'rgba(34, 197, 94, 0.12)'; }
                  else if (block.type === 'cert') { badgeColor = '#f59e0b'; badgeBg = 'rgba(245, 158, 11, 0.15)'; }

                  return (
                    <div
                      key={block.id}
                      onClick={() => setActiveItem(block.id)}
                      className={isFriction ? 'friction-node' : isLeak ? 'leak-node' : 'glass-card'}
                      style={{
                        padding: isMobile ? '14px' : '16px 20px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '12px',
                        cursor: 'pointer',
                        opacity: isCompleted ? 0.72 : 1,
                        borderColor: isColliding ? 'var(--color-sun-amber)' : undefined,
                        borderLeft: isActive ? `5px solid ${badgeColor}` : undefined,
                        background: isActive ? 'var(--bg-surface-elevated)' : undefined
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '10px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flex: '1 1 220px' }}>
                          {onToggleBlockStatus && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onToggleBlockStatus(block);
                              }}
                              style={{ background: 'transparent', color: isCompleted ? 'var(--color-leaf-primary)' : 'var(--text-muted)', padding: '2px', display: 'flex', flexShrink: 0 }}
                              title={isCompleted ? 'Mark Planned' : 'Complete Block'}
                            >
                              {isCompleted ? <CheckCircle2 size={18} /> : <Circle size={18} />}
                            </button>
                          )}

                          <div style={{ color: badgeColor, display: 'flex', alignItems: 'center', justifyContent: 'center', background: badgeBg, padding: '8px', borderRadius: 'var(--radius-sm)', flexShrink: 0 }}>
                            {getBlockIcon(block)}
                          </div>

                          <div style={{ minWidth: 0 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', fontWeight: '800', color: 'var(--text-muted)' }}>
                                {formatDisplayTime(block.time, timeFormat)}
                              </span>
                              <span style={{
                                fontSize: '14px',
                                fontWeight: '800',
                                color: isLeak ? 'var(--color-leak-rust)' : isCompleted ? 'var(--text-muted)' : 'var(--text-main)',
                                textDecoration: isCompleted ? 'line-through' : 'none'
                              }}>
                                {block.title}
                              </span>
                              {block.isProjectedAnchor && (
                                <span style={{ fontSize: '9px', padding: '2px 6px', borderRadius: '4px', background: 'var(--bg-surface-elevated)', border: '1px solid var(--border-light)', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                                  ANCHOR
                                </span>
                              )}
                              {isColliding && (
                                <span style={{ fontSize: '9px', padding: '2px 6px', borderRadius: '4px', background: 'var(--color-sun-light)', color: 'var(--color-sun-warm)', fontFamily: 'var(--font-mono)', fontWeight: '800' }}>
                                  OVERLAP
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', fontWeight: '800', padding: '5px 10px', borderRadius: 'var(--radius-sm)', color: badgeColor, background: badgeBg }}>
                            {block.duration}m
                          </span>

                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onOpenComposer(block, 'schedule');
                            }}
                            style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-light)', color: 'var(--text-muted)', padding: '6px', borderRadius: 'var(--radius-sm)', display: 'flex', alignItems: 'center' }}
                            title="Edit Block"
                          >
                            <Edit3 size={13} />
                          </button>

                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteBlock(block.id);
                            }}
                            style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-light)', color: 'var(--text-muted)', padding: '6px', borderRadius: 'var(--radius-sm)', display: 'flex', alignItems: 'center' }}
                            title="Delete Block"
                          >
                            <Trash2 size={13} />
                          </button>

                          {isLeak && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                onRebalanceLeak(block);
                              }}
                              style={{ background: 'var(--color-leak-rust)', color: '#fff', padding: '5px 12px', borderRadius: 'var(--radius-sm)', fontSize: '10px', fontWeight: '800' }}
                            >
                              REBALANCE
                            </button>
                          )}
                        </div>
                      </div>

                      {hasBreak && (
                        <div style={{
                          padding: '10px 12px',
                          background: 'var(--color-leaf-light)',
                          border: '1px dashed var(--color-leaf-border)',
                          borderRadius: 'var(--radius-sm)',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          gap: '6px',
                          fontSize: '11px',
                          fontFamily: 'var(--font-mono)'
                        }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                            <Utensils size={14} color="var(--color-leaf-primary)" />
                            <span style={{ fontWeight: '700', color: 'var(--text-main)' }}>
                              Embedded Break: {block.breakTitle || 'Midday Lunch'} ({formatDisplayTime(block.breakStart, timeFormat)})
                            </span>
                            <span style={{ color: 'var(--text-muted)' }}>
                              • {block.breakDuration}m carved out
                            </span>
                          </div>
                          <div style={{ color: 'var(--color-leaf-primary)', fontWeight: '800' }}>
                            Net Labor: {(netLaborMinutes / 60).toFixed(1)}h | Lunch: {(block.breakDuration / 60).toFixed(1)}h
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      )}

      {/* VIEWPORT 2: WEEK VIEW */}
      {viewMode === 'week' && (
        <WeekCalendarView
          schedule={schedule}
          schedulesByDate={schedulesByDate}
          dismissedAnchorsByDate={dismissedAnchorsByDate}
          selectedDate={selectedDate}
          onSelectDate={onSelectDate}
          recurringAnchors={recurringAnchors}
          timeFormat={timeFormat}
          isMobile={isMobile}
          onEditBlock={(block) => onOpenComposer(block, 'schedule')}
        />
      )}

      {/* VIEWPORT 3: MONTH VIEW */}
      {viewMode === 'month' && (
        <MonthCalendarView
          academics={academics}
          certifications={certifications}
          tasks={tasks}
          schedulesByDate={schedulesByDate}
          dismissedAnchorsByDate={dismissedAnchorsByDate}
          recurringAnchors={recurringAnchors}
          onSelectDateAndOpenDay={(dateKey) => {
            if (onSelectDate) onSelectDate(dateKey);
            setViewMode('day');
          }}
          isMobile={isMobile}
        />
      )}
    </div>
  );
}
