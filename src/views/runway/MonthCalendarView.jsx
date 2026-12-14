// src/views/runway/MonthCalendarView.jsx - Google Calendar-style Proportional Month Horizon View (No Emojis)

import React, { useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { getDateKey, getEffectiveScheduleForDate } from '../../utils/chronomancyEngine';

export function MonthCalendarView({
  academics = [],
  certifications = [],
  tasks = [],
  schedulesByDate = {},
  dismissedAnchorsByDate = {},
  recurringAnchors = [],
  onSelectDateAndOpenDay,
  isMobile = false
}) {
  const now = new Date();
  const [viewDate, setViewDate] = useState(new Date(now.getFullYear(), now.getMonth(), 1));
  const [selectedDay, setSelectedDay] = useState(now.getDate());

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const firstDayOfWeek = new Date(year, month, 1).getDay();
  const daysInCurrentMonth = new Date(year, month + 1, 0).getDate();
  const daysInPrevMonth = new Date(year, month, 0).getDate();

  const prevMonth = () => {
    setViewDate(new Date(year, month - 1, 1));
    setSelectedDay(1);
  };

  const nextMonth = () => {
    setViewDate(new Date(year, month + 1, 1));
    setSelectedDay(1);
  };

  // Build real events per day from effective schedules, ISO due dates on tasks/academics, and cert targets
  const eventsByDay = {};

  for (let d = 1; d <= daysInCurrentMonth; d++) {
    const cellDate = new Date(year, month, d, 12, 0, 0);
    const cellKey = getDateKey(cellDate);
    const dayEvents = [];

    const dayBlocks = getEffectiveScheduleForDate(
      cellKey,
      schedulesByDate,
      recurringAnchors,
      dismissedAnchorsByDate
    );

    dayBlocks.forEach((b) => {
      dayEvents.push({
        id: `blk-${b.id}`,
        title: `${b.title} (${b.duration}m)`,
        color: b.type === 'work' ? 'var(--color-sun-warm)' : b.type === 'leak' ? 'var(--color-leak-rust)' : 'var(--color-leaf-primary)',
        bg: b.type === 'work' ? 'var(--color-sun-light)' : b.type === 'leak' ? 'var(--color-leak-bg)' : 'var(--color-leaf-light)'
      });
    });

    // Plot tasks with matching YYYY-MM-DD dueDate
    tasks.forEach(t => {
      if (t.dueDate === cellKey && !t.completed) {
        dayEvents.push({
          id: `task-${t.id}`,
          title: `Due: ${t.title}`,
          color: 'var(--color-sun-amber)',
          bg: 'var(--color-sun-light)'
        });
      }
    });

    // Plot academic assignments with matching YYYY-MM-DD dueDate
    academics.forEach(course => {
      (course.assignments || []).forEach(assn => {
        if (assn.dueDate === cellKey && !assn.completed) {
          dayEvents.push({
            id: `assn-${assn.id}`,
            title: `${course.code}: ${assn.title}`,
            color: course.color || 'var(--color-leaf-primary)',
            bg: 'var(--color-leaf-light)'
          });
        }
      });
    });

    const monthNameLower = monthNames[month].toLowerCase();
    certifications.forEach(cert => {
      const target = (cert.targetExamDate || '').toLowerCase();
      if (target.includes(monthNameLower) && new RegExp(`\\b${d}\\b`).test(target)) {
        dayEvents.push({
          id: `cert-${cert.id}`,
          title: `Exam Target: ${cert.title}`,
          color: 'var(--color-sun-amber)',
          bg: 'var(--color-sun-light)'
        });
      }
    });

    if (dayEvents.length > 0) {
      eventsByDay[d] = dayEvents;
    }
  }

  // Build grid cells (pre-padding + active days + post-padding to 35 or 42 cells)
  const cells = [];

  for (let i = firstDayOfWeek - 1; i >= 0; i--) {
    cells.push({
      day: daysInPrevMonth - i,
      isCurrentMonth: false,
      isPrev: true
    });
  }

  for (let d = 1; d <= daysInCurrentMonth; d++) {
    const isToday = d === now.getDate() && month === now.getMonth() && year === now.getFullYear();
    cells.push({
      day: d,
      isCurrentMonth: true,
      isToday,
      events: eventsByDay[d] || []
    });
  }

  const totalCells = cells.length <= 35 ? 35 : 42;
  const remainingCells = totalCells - cells.length;
  for (let d = 1; d <= remainingCells; d++) {
    cells.push({
      day: d,
      isCurrentMonth: false,
      isNext: true
    });
  }

  const handleTodayClick = () => {
    const t = new Date();
    setViewDate(new Date(t.getFullYear(), t.getMonth(), 1));
    setSelectedDay(t.getDate());
  };

  return (
    <div className="glass-panel section-panel" style={{ padding: isMobile ? '14px' : '20px', display: 'flex', flexDirection: 'column', gap: '14px', width: '100%' }}>
      
      {/* Month Navigation Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
        <div>
          <h3 style={{ fontSize: isMobile ? '16px' : '18px', fontWeight: '800', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Calendar size={isMobile ? 17 : 20} color="var(--color-leaf-primary)" />
            {monthNames[month].toUpperCase()} {year}
          </h3>
          {!isMobile && (
            <p style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
              Monthly macro horizon: live scheduled weaves, recurring anchors & certification milestones ({academics.length} active courses)
            </p>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button
            onClick={handleTodayClick}
            style={{
              background: 'var(--bg-surface)',
              border: '1px solid var(--border-light)',
              color: 'var(--text-main)',
              padding: '6px 12px',
              borderRadius: 'var(--radius-sm)',
              fontSize: '11px',
              fontWeight: '700'
            }}
          >
            Today
          </button>

          <div style={{ display: 'flex', gap: '4px' }}>
            <button
              onClick={prevMonth}
              style={{
                background: 'var(--bg-surface)',
                border: '1px solid var(--border-light)',
                padding: '6px',
                borderRadius: 'var(--radius-sm)',
                color: 'var(--text-muted)',
                display: 'flex',
                alignItems: 'center'
              }}
              title="Previous Month"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              onClick={nextMonth}
              style={{
                background: 'var(--bg-surface)',
                border: '1px solid var(--border-light)',
                padding: '6px',
                borderRadius: 'var(--radius-sm)',
                color: 'var(--text-muted)',
                display: 'flex',
                alignItems: 'center'
              }}
              title="Next Month"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Compact Fit-to-Screen Month + Selected Agenda on Mobile; 780px Grid on Desktop */}
      {isMobile ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
            gap: '4px',
            textAlign: 'center',
            fontSize: '10px',
            fontWeight: '800',
            color: 'var(--text-muted)',
            fontFamily: 'var(--font-mono)'
          }}>
            <span>S</span><span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
            gap: '4px'
          }}>
            {cells.map((cell, idx) => {
              const { day, isCurrentMonth, isToday, events = [] } = cell;
              const isSelected = isCurrentMonth && selectedDay === day;
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={!isCurrentMonth}
                  onClick={() => isCurrentMonth && setSelectedDay(day)}
                  style={{
                    minHeight: '44px',
                    background: isSelected
                      ? 'var(--color-leaf-light)'
                      : isToday
                      ? 'var(--bg-surface-elevated)'
                      : isCurrentMonth
                      ? 'var(--bg-surface)'
                      : 'transparent',
                    border: isSelected
                      ? '1.5px solid var(--color-leaf-primary)'
                      : isToday
                      ? '1px solid var(--color-leaf-border)'
                      : '1px solid var(--border-light)',
                    borderRadius: 'var(--radius-sm)',
                    padding: '4px 2px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    opacity: isCurrentMonth ? 1 : 0.28,
                    cursor: isCurrentMonth ? 'pointer' : 'default'
                  }}
                >
                  <span style={{
                    fontSize: '12px',
                    fontWeight: isToday || isSelected ? '800' : '600',
                    fontFamily: 'var(--font-mono)',
                    color: isToday || isSelected ? 'var(--color-leaf-primary)' : 'var(--text-main)'
                  }}>
                    {day}
                  </span>

                  <div style={{ display: 'flex', gap: '3px', minHeight: '6px', alignItems: 'center' }}>
                    {events.slice(0, 3).map(ev => (
                      <span
                        key={ev.id}
                        style={{
                          width: '5px',
                          height: '5px',
                          borderRadius: '50%',
                          background: ev.color
                        }}
                      />
                    ))}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Selected Day Agenda Card */}
          <div className="glass-card" style={{ padding: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '12px', fontWeight: '800', fontFamily: 'var(--font-mono)', color: 'var(--text-main)' }}>
                {monthNames[month].toUpperCase()} {selectedDay}, {year}
              </span>
              {selectedDay === now.getDate() && month === now.getMonth() && year === now.getFullYear() && (
                <span style={{ fontSize: '9px', background: 'var(--color-leaf-primary)', color: '#000', padding: '1px 6px', borderRadius: '3px', fontWeight: '800', fontFamily: 'var(--font-mono)' }}>
                  TODAY
                </span>
              )}
            </div>

            {(eventsByDay[selectedDay] || []).length === 0 ? (
              <div style={{ fontSize: '11px', color: 'var(--text-dim)', fontStyle: 'italic' }}>
                No blocks or milestones logged for this date.
              </div>
            ) : (
              (eventsByDay[selectedDay] || []).map(ev => (
                <div
                  key={ev.id}
                  style={{
                    background: ev.bg || 'var(--color-leaf-light)',
                    borderLeft: `3px solid ${ev.color}`,
                    padding: '8px 10px',
                    borderRadius: '4px',
                    fontSize: '12px',
                    fontWeight: '700',
                    color: 'var(--text-main)'
                  }}
                >
                  {ev.title}
                </div>
              ))
            )}

            {onSelectDateAndOpenDay && (
              <button
                type="button"
                onClick={() => onSelectDateAndOpenDay(getDateKey(new Date(year, month, selectedDay, 12, 0, 0)))}
                style={{
                  alignSelf: 'flex-start',
                  background: 'var(--color-leaf-light)',
                  border: '1px solid var(--color-leaf-border)',
                  color: 'var(--color-leaf-primary)',
                  padding: '6px 10px',
                  borderRadius: '4px',
                  fontSize: '11px',
                  fontWeight: '800'
                }}
              >
                Open Day Runway
              </button>
            )}
          </div>
        </div>
      ) : (
      <div style={{ overflowX: 'auto', width: '100%', paddingBottom: '4px' }}>
        <div style={{ minWidth: '780px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
          
          {/* Weekday Column Headers */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(7, 1fr)',
            gap: '6px',
            textAlign: 'center',
            fontSize: '11px',
            fontWeight: '800',
            color: 'var(--text-muted)',
            fontFamily: 'var(--font-mono)',
            paddingBottom: '4px'
          }}>
            <span>SUN</span><span>MON</span><span>TUE</span><span>WED</span><span>THU</span><span>FRI</span><span>SAT</span>
          </div>

          {/* Sized Proportional Calendar Grid */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(7, 1fr)',
            gap: '6px'
          }}>
            {cells.map((cell, idx) => {
              const { day, isCurrentMonth, isToday, events = [] } = cell;

              return (
                <div
                  key={idx}
                  style={{
                    minHeight: '105px',
                    height: '115px',
                    background: isToday ? 'var(--bg-surface-elevated)' : isCurrentMonth ? 'var(--bg-surface)' : 'rgba(0, 0, 0, 0.2)',
                    border: isToday ? '2px solid var(--color-leaf-primary)' : '1px solid var(--border-light)',
                    borderRadius: 'var(--radius-sm)',
                    padding: '8px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    opacity: isCurrentMonth ? 1 : 0.4,
                    transition: 'border-color 0.15s ease, background 0.15s ease',
                    boxShadow: isToday ? 'var(--shadow-glow-leaf)' : 'none',
                    overflow: 'hidden'
                  }}
                >
                  {/* Day Number Header */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{
                      fontSize: '12px',
                      fontWeight: isToday ? '900' : '700',
                      fontFamily: 'var(--font-mono)',
                      color: isToday ? 'var(--color-leaf-primary)' : isCurrentMonth ? 'var(--text-main)' : 'var(--text-dim)'
                    }}>
                      {day}
                    </span>

                    {isToday && (
                      <span style={{
                        fontSize: '9px',
                        background: 'var(--color-leaf-primary)',
                        color: '#000',
                        padding: '1px 5px',
                        borderRadius: '3px',
                        fontWeight: '800',
                        fontFamily: 'var(--font-mono)'
                      }}>
                        TODAY
                      </span>
                    )}
                  </div>

                  {/* Day Events Stack */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', overflowY: 'auto', maxHeight: '78px', paddingRight: '2px' }}>
                    {events.map((ev) => (
                      <div
                        key={ev.id}
                        style={{
                          background: ev.bg || 'var(--color-leaf-light)',
                          borderLeft: `3px solid ${ev.color}`,
                          padding: '3px 6px',
                          borderRadius: '3px',
                          fontSize: '10px',
                          fontWeight: '700',
                          color: 'var(--text-main)',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          lineHeight: '1.2'
                        }}
                        title={ev.title}
                      >
                        {ev.title}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

        </div>
      </div>
      )}

    </div>
  );
}
