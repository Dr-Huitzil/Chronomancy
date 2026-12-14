// src/views/runway/WeekCalendarView.jsx - Google Calendar-style 7-Day Column Grid View (No Emojis)

import React from 'react';
import { Briefcase, Bus, Coffee, BookOpen, Laptop, Award, AlertOctagon } from 'lucide-react';
import { formatDisplayTime } from '../../utils/timeUtils';
import { getWeekDates, getDateKey, getEffectiveScheduleForDate } from '../../utils/chronomancyEngine';

export function WeekCalendarView({
  schedule = [],
  schedulesByDate = {},
  dismissedAnchorsByDate = {},
  selectedDate = getDateKey(),
  onSelectDate,
  recurringAnchors = [],
  timeFormat = '12h',
  isMobile = false,
  onEditBlock
}) {
  const weekDays = getWeekDates(selectedDate);

  const getBlockIcon = (block) => {
    if (block.type === 'work') return <Briefcase size={12} />;
    if (block.type === 'friction') return <Bus size={12} />;
    if (block.type === 'leak') return <AlertOctagon size={12} />;
    if (block.type === 'project') return <Laptop size={12} />;
    if (block.type === 'cert') return <Award size={12} />;
    if (block.type === 'routine') return <Coffee size={12} />;
    return <BookOpen size={12} />;
  };

  const getItemsForDay = (dayInfo) => {
    if (dayInfo.dateKey === selectedDate && schedule.length > 0) {
      return schedule;
    }
    return getEffectiveScheduleForDate(
      dayInfo.dateKey,
      schedulesByDate,
      recurringAnchors,
      dismissedAnchorsByDate
    );
  };

  const getBlockColors = (type) => {
    if (type === 'work') return { color: 'var(--color-sun-warm)', bg: 'var(--color-sun-light)' };
    if (type === 'friction') return { color: 'var(--color-transit-terracotta)', bg: 'var(--color-transit-bg)' };
    if (type === 'leak') return { color: 'var(--color-leak-rust)', bg: 'var(--color-leak-bg)' };
    return { color: 'var(--color-leaf-primary)', bg: 'var(--color-leaf-light)' };
  };

  if (isMobile) {
    const activeDayInfo = weekDays.find(d => d.dateKey === selectedDate) || weekDays[0];
    const activeItems = getItemsForDay(activeDayInfo);
    const activeTotalMins = activeItems.reduce((acc, curr) => acc + (curr.duration || 0), 0);

    return (
      <div className="glass-panel section-panel" style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {/* 7-Day Selector Strip (Fit to screen, live week dates) */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: '4px' }}>
          {weekDays.map((dayInfo) => {
            const isSelected = dayInfo.dateKey === activeDayInfo.dateKey;
            const items = getItemsForDay(dayInfo);
            const totalHours = (items.reduce((acc, curr) => acc + (curr.duration || 0), 0) / 60).toFixed(0);

            return (
              <button
                key={dayInfo.dateKey}
                type="button"
                onClick={() => onSelectDate && onSelectDate(dayInfo.dateKey)}
                style={{
                  background: isSelected ? 'var(--color-leaf-primary)' : dayInfo.isToday ? 'var(--color-leaf-light)' : 'var(--bg-surface)',
                  border: isSelected
                    ? '1px solid var(--color-leaf-primary)'
                    : dayInfo.isToday
                    ? '1px solid var(--color-leaf-border)'
                    : '1px solid var(--border-light)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '6px 2px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '2px',
                  color: isSelected ? '#000' : 'var(--text-main)'
                }}
              >
                <span style={{ fontSize: '10px', fontWeight: '800' }}>{dayInfo.dayName}</span>
                <span style={{ fontSize: '11px', fontWeight: '800', fontFamily: 'var(--font-mono)' }}>{dayInfo.dayNumber}</span>
                <span style={{
                  fontSize: '9px',
                  fontFamily: 'var(--font-mono)',
                  opacity: isSelected ? 0.85 : 0.65,
                  color: isSelected ? '#000' : dayInfo.isToday ? 'var(--color-leaf-primary)' : 'var(--text-muted)'
                }}>
                  {totalHours}h
                </span>
              </button>
            );
          })}
        </div>

        {/* Selected Day Summary Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-light)', paddingBottom: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '14px', fontWeight: '800', color: 'var(--text-main)' }}>
              {activeDayInfo.dayName} {activeDayInfo.dayNumber}
            </span>
            {activeDayInfo.isToday && (
              <span style={{ fontSize: '9px', padding: '2px 6px', borderRadius: '3px', background: 'var(--color-leaf-light)', color: 'var(--color-leaf-primary)', fontWeight: '800', fontFamily: 'var(--font-mono)' }}>
                TODAY
              </span>
            )}
          </div>
          <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
            {(activeTotalMins / 60).toFixed(1)}h planned ({activeItems.length})
          </span>
        </div>

        {/* Selected Day Agenda Cards */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {activeItems.length === 0 ? (
            <div style={{ padding: '28px 12px', textAlign: 'center', color: 'var(--text-dim)', fontSize: '12px', border: '1px dashed var(--border-light)', borderRadius: 'var(--radius-sm)' }}>
              Open Margin — No blocks scheduled for {activeDayInfo.dayName}
            </div>
          ) : (
            activeItems.map((item, idx) => {
              const { color, bg } = getBlockColors(item.type);
              return (
                <div
                  key={`${item.id}-${idx}`}
                  onClick={() => onEditBlock(item)}
                  style={{
                    background: bg,
                    borderLeft: `4px solid ${color}`,
                    padding: '10px 12px',
                    borderRadius: 'var(--radius-sm)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '10px',
                    cursor: 'pointer'
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: '800', fontSize: '13px', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span style={{ color }}>{getBlockIcon(item)}</span>
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.title}</span>
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', marginTop: '2px' }}>
                      {formatDisplayTime(item.time, timeFormat)}
                      {item.isAnchor ? ' • Anchor' : ''}
                    </div>
                  </div>
                  <span style={{
                    fontSize: '11px',
                    fontFamily: 'var(--font-mono)',
                    fontWeight: '800',
                    color,
                    flexShrink: 0
                  }}>
                    {item.duration}m
                  </span>
                </div>
              );
            })
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="glass-panel" style={{ padding: '16px', overflowX: 'auto' }}>
      
      {/* 7-Day Header */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(130px, 1fr))', gap: '8px', minWidth: '920px' }}>
        {weekDays.map((dayInfo) => {
          const isSelected = dayInfo.dateKey === selectedDate;
          const items = getItemsForDay(dayInfo);
          const totalMins = items.reduce((acc, curr) => acc + (curr.duration || 0), 0);

          return (
            <div
              key={dayInfo.dateKey}
              onClick={() => onSelectDate && onSelectDate(dayInfo.dateKey)}
              style={{
                background: dayInfo.isToday || isSelected ? 'var(--bg-surface-elevated)' : 'var(--bg-surface)',
                border: dayInfo.isToday
                  ? '2px solid var(--color-leaf-primary)'
                  : isSelected
                  ? '1.5px solid var(--color-sun-amber)'
                  : '1px solid var(--border-light)',
                borderRadius: 'var(--radius-md)',
                padding: '10px',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
                minHeight: '480px',
                cursor: 'pointer'
              }}
            >
              {/* Day Header */}
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                paddingBottom: '8px',
                borderBottom: '1px solid var(--border-light)'
              }}>
                <div>
                  <span style={{ fontSize: '13px', fontWeight: '800', color: dayInfo.isToday ? 'var(--color-leaf-primary)' : 'var(--text-main)' }}>
                    {dayInfo.dayName} {dayInfo.dayNumber}
                  </span>
                  {dayInfo.isToday && (
                    <span style={{ fontSize: '9px', marginLeft: '6px', padding: '1px 4px', borderRadius: '3px', background: 'var(--color-leaf-light)', color: 'var(--color-leaf-primary)', fontWeight: '800' }}>
                      TODAY
                    </span>
                  )}
                </div>
                <span style={{ fontSize: '10px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                  {(totalMins / 60).toFixed(1)}h
                </span>
              </div>

              {/* Day Scheduled Blocks */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {items.length === 0 ? (
                  <div style={{ fontSize: '10px', color: 'var(--text-dim)', textAlign: 'center', marginTop: '20px' }}>
                    Open Margin
                  </div>
                ) : (
                  items.map((item, idx) => {
                    const { color, bg } = getBlockColors(item.type);

                    return (
                      <div
                        key={`${item.id}-${idx}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectDate && onSelectDate(dayInfo.dateKey);
                          onEditBlock(item);
                        }}
                        style={{
                          background: bg,
                          borderLeft: `3px solid ${color}`,
                          padding: '6px 8px',
                          borderRadius: 'var(--radius-sm)',
                          fontSize: '10px',
                          cursor: 'pointer'
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: '700', color: 'var(--text-main)', marginBottom: '2px' }}>
                          <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                            {getBlockIcon(item)}
                            {item.title}
                          </span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: '9px' }}>
                          <span>{formatDisplayTime(item.time, timeFormat)}</span>
                          <span>{item.duration}m</span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>

    </div>
  );
}
