// src/components/Navigation.jsx - Sidebar (Desktop) and Bottom Dock (Mobile)

import React, { useState, useEffect } from 'react';
import {
  Clock, Trees, Scale, Settings, Sun, Moon,
  AlertTriangle, CheckCircle2, BatteryCharging, Plus, PlusCircle,
  ListTodo, X, ChevronRight, ChevronDown, Palette, BookOpen, Check
} from 'lucide-react';
import { getSolarDaylightProgress, calculateMoonPhase, getTimezoneInfo } from '../utils/solarLunarUtils';

export function Navigation({
  currentView,
  onNavigate,
  theme,
  onToggleTheme,
  onSetTheme,
  accent = 'moss',
  onSelectAccent,
  data,
  isMobile,
  timeFormat = '12h',
  onToggleTimeFormat,
  onQuickAdd
}) {
  const { runwaySchedule, user } = data;
  const [isSystemOpen, setIsSystemOpen] = useState(false);
  const [systemTab, setSystemTab] = useState('customize'); // 'customize' | 'guide'

  const accentPalettes = [
    { id: 'moss', name: 'Spectral Moss', primary: '#2ee6a8', secondary: '#f59e0b', note: 'Default OLED horology' },
    { id: 'ember', name: 'Solar Ember', primary: '#f59e0b', secondary: '#fb923c', note: 'Warm forge amber' },
    { id: 'cyan', name: 'Astral Cyan', primary: '#38bdf8', secondary: '#2ee6a8', note: 'Crisp celestial sky' },
    { id: 'eclipse', name: 'Crimson Eclipse', primary: '#f43f5e', secondary: '#f59e0b', note: 'Blood moon contrast' },
    { id: 'gold', name: 'Verdant Gold', primary: '#a3e635', secondary: '#eab308', note: 'Botanical solar flare' }
  ];

  const guideSections = [
    {
      title: '1. The 1,440-Minute Zero-Sum Law',
      body: 'Every day holds exactly 1,440 minutes. Sleep, committed shifts, transit friction, focus blocks, and attention leaks all draw from the same fixed pool. Unallocated margin is visible in the top battery bar.'
    },
    {
      title: '2. The Runway & Carved Breaks',
      body: 'Switch between Day (proportional grid or compact list), Week, Month, and Board views. Work shifts can embed a protected lunch or break deduction so your net labor hours stay accurate without overlap warnings.'
    },
    {
      title: '3. Tasks & Horizons Pipeline',
      body: 'Capture raw ideas in Brainstorm, size them in Planned, and tap WEAVE to place them directly onto today’s Runway. Use the Horizons tab inside Tasks to pull course assignments or incubator projects into your pipeline.'
    },
    {
      title: '4. The Grove & Chrono-Audit',
      body: 'Logged focus sessions grow specimens in The Grove and award INT, DEX, and WIS XP. When unbudgeted leaks occur, open Audit to rebalance the debt from another block and inspect compounding annual time cost.'
    },
    {
      title: '5. Radial Clock Dial & Chronometer',
      body: 'Tap any Start or End Time box to drag the circular clock dial to the exact minute, or open Construct (+) for one-tap presets, gap claiming, and a live Focus Chronometer.'
    }
  ];

  const [solarData, setSolarData] = useState(() => getSolarDaylightProgress(new Date(), timeFormat));
  const [lunarData, setLunarData] = useState(() => calculateMoonPhase());
  const [tzInfo, setTzInfo] = useState(() => getTimezoneInfo());

  useEffect(() => {
    const update = () => {
      setSolarData(getSolarDaylightProgress(new Date(), timeFormat));
      setLunarData(calculateMoonPhase());
      setTzInfo(getTimezoneInfo());
    };
    const timer = setInterval(update, 60000);
    return () => clearInterval(timer);
  }, [timeFormat]);

  const totalAllocatedMinutes = runwaySchedule.reduce((acc, curr) => acc + curr.duration, 0) + user.sleepMinutesBudget;
  const remainingMinutes = Math.max(0, user.dailyCapacityMinutes - totalAllocatedMinutes);
  const totalLeakMinutes = runwaySchedule
    .filter(item => item.type === 'leak')
    .reduce((acc, curr) => acc + curr.duration, 0);

  const batteryPercent = Math.min(100, Math.round((totalAllocatedMinutes / user.dailyCapacityMinutes) * 100));

  const navItems = [
    { id: 'runway', label: 'The Runway', shortLabel: 'Runway', Icon: Clock, desc: '24h Tactical Schedule' },
    { id: 'tasks', label: 'Tasks & Horizons', shortLabel: 'Tasks', Icon: ListTodo, desc: 'Pipeline, Syllabi & Certs' },
    { id: 'construct', label: 'Construct', shortLabel: 'Log', Icon: PlusCircle, desc: 'Minute-Level Time Logger' },
    { id: 'grove', label: 'The Grove', shortLabel: 'Grove', Icon: Trees, desc: 'Focus Garden & Grind Stats' },
    { id: 'audit', label: 'Chrono-Audit', shortLabel: 'Audit', Icon: Scale, desc: 'Zero-Based Minute Ledger' },
    { id: 'settings', label: 'Settings', shortLabel: 'Settings', Icon: Settings, desc: 'Display & Capacity' }
  ];

  const handleMobileNav = (viewId) => {
    setIsSystemOpen(false);
    onNavigate(viewId);
  };

  const renderSystemWindow = () => {
    if (!isSystemOpen) return null;

    return (
      <div
        className="modal-backdrop"
        style={{ zIndex: 1500 }}
        onClick={() => setIsSystemOpen(false)}
      >
        <div
          className="glass-panel modal-sheet"
          style={{ maxWidth: '520px', display: 'flex', flexDirection: 'column', gap: '14px', padding: '20px' }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="sheet-grab-handle" />

          {/* System Window Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
            <div>
              <h2 style={{ fontSize: '15px', fontWeight: '800', color: 'var(--text-main)' }}>
                CHRONOMANCY SYSTEM
              </h2>
              <p style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                {tzInfo.label}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsSystemOpen(false)}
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
              <X size={16} />
            </button>
          </div>

          {/* Sub-Menu Tabs: Theme & Color vs Field Guide */}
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
              onClick={() => setSystemTab('customize')}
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
                background: systemTab === 'customize' ? 'var(--color-leaf-primary)' : 'transparent',
                color: systemTab === 'customize' ? '#000' : 'var(--text-muted)'
              }}
            >
              <Palette size={13} />
              <span>Theme & Color</span>
            </button>

            <button
              type="button"
              onClick={() => setSystemTab('guide')}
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
                background: systemTab === 'guide' ? 'var(--color-leaf-primary)' : 'transparent',
                color: systemTab === 'guide' ? '#000' : 'var(--text-muted)'
              }}
            >
              <BookOpen size={13} />
              <span>Field Guide</span>
            </button>
          </div>

          {/* TAB 1: THEME & COLOR CUSTOMIZATION */}
          {systemTab === 'customize' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {/* 1,440m Allocation & Solar/Lunar Telemetry Card */}
              <div className="glass-card" style={{ padding: '12px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', fontFamily: 'var(--font-mono)', marginBottom: '6px' }}>
                    <span style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '5px' }}>
                      <BatteryCharging size={13} color="var(--color-leaf-primary)" />
                      1,440m ALLOCATION
                    </span>
                    <span style={{ fontWeight: '800', color: 'var(--text-main)' }}>
                      {totalAllocatedMinutes}m ({batteryPercent}%)
                    </span>
                  </div>
                  <div className="solar-battery-bar" style={{ height: '7px' }}>
                    <div className="solar-battery-fill" style={{ width: `${batteryPercent}%` }} />
                  </div>
                  <div style={{ fontSize: '10px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', marginTop: '4px', textAlign: 'right' }}>
                    {remainingMinutes}m unallocated margin
                  </div>
                </div>

                <div style={{
                  borderTop: '1px dashed var(--border-light)',
                  paddingTop: '8px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '6px',
                  fontSize: '11px'
                }}>
                  <span style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    fontWeight: '800',
                    color: solarData.isDay ? 'var(--color-sun-warm)' : 'var(--color-leaf-primary)'
                  }}>
                    {solarData.isDay ? <Sun size={13} /> : <span>{lunarData.moonEmoji}</span>}
                    {solarData.isDay ? `Solar Arc ${solarData.progressPercent}%` : 'Night Hours'}
                    {' • '}
                    {solarData.isDay ? `Dusk ${solarData.sunsetTime}` : `Dawn ${solarData.sunriseTime}`}
                  </span>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--text-muted)' }}>
                    {lunarData.moonEmoji} {lunarData.phaseName}
                  </span>
                </div>
              </div>

              {/* Display Surface Mode */}
              <div>
                <div style={{ fontSize: '10px', fontWeight: '800', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', marginBottom: '6px' }}>
                  DISPLAY ATMOSPHERE
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                  <button
                    type="button"
                    onClick={() => (onSetTheme ? onSetTheme('dark') : theme !== 'dark' && onToggleTheme())}
                    style={{
                      background: theme === 'dark' ? 'var(--color-leaf-light)' : 'var(--bg-surface)',
                      border: theme === 'dark' ? '1.5px solid var(--color-leaf-primary)' : '1px solid var(--border-light)',
                      borderRadius: 'var(--radius-sm)',
                      padding: '10px 12px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      textAlign: 'left',
                      color: 'var(--text-main)'
                    }}
                  >
                    <span style={{ width: '18px', height: '18px', borderRadius: '50%', background: '#000000', border: '1px solid var(--border-strong)', flexShrink: 0 }} />
                    <div>
                      <div style={{ fontSize: '12px', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '5px' }}>
                        <Moon size={12} color="var(--color-leaf-primary)" />
                        <span>OLED Void</span>
                      </div>
                      <div style={{ fontSize: '9px', color: 'var(--text-muted)' }}>True #000000 canvas</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => (onSetTheme ? onSetTheme('light') : theme !== 'light' && onToggleTheme())}
                    style={{
                      background: theme === 'light' ? 'var(--color-leaf-light)' : 'var(--bg-surface)',
                      border: theme === 'light' ? '1.5px solid var(--color-leaf-primary)' : '1px solid var(--border-light)',
                      borderRadius: 'var(--radius-sm)',
                      padding: '10px 12px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      textAlign: 'left',
                      color: 'var(--text-main)'
                    }}
                  >
                    <span style={{ width: '18px', height: '18px', borderRadius: '50%', background: '#f6f7f2', border: '1px solid #cbd5e1', flexShrink: 0 }} />
                    <div>
                      <div style={{ fontSize: '12px', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '5px' }}>
                        <Sun size={12} color="var(--color-sun-amber)" />
                        <span>Parchment</span>
                      </div>
                      <div style={{ fontSize: '9px', color: 'var(--text-muted)' }}>Clean sunlit mode</div>
                    </div>
                  </button>
                </div>
              </div>

              {/* Spectral Accent Color Picker */}
              {onSelectAccent && (
                <div>
                  <div style={{ fontSize: '10px', fontWeight: '800', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', marginBottom: '6px' }}>
                    SPECTRAL ACCENT PALETTE
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {accentPalettes.map((pal) => {
                      const isSelected = accent === pal.id;
                      return (
                        <button
                          key={pal.id}
                          type="button"
                          onClick={() => onSelectAccent(pal.id)}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '9px 12px',
                            borderRadius: 'var(--radius-sm)',
                            background: isSelected ? 'var(--bg-surface-elevated)' : 'var(--bg-surface)',
                            border: isSelected ? `1.5px solid ${pal.primary}` : '1px solid var(--border-light)',
                            color: 'var(--text-main)',
                            textAlign: 'left'
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <div style={{ display: 'flex', alignItems: 'center' }}>
                              <span style={{ width: '14px', height: '14px', borderRadius: '50%', background: pal.primary, border: '1px solid rgba(255,255,255,0.25)' }} />
                              <span style={{ width: '14px', height: '14px', borderRadius: '50%', background: pal.secondary, marginLeft: '-5px', border: '1px solid rgba(0,0,0,0.6)' }} />
                            </div>
                            <div>
                              <div style={{ fontSize: '12px', fontWeight: '800' }}>{pal.name}</div>
                              <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>{pal.note}</div>
                            </div>
                          </div>
                          {isSelected && <Check size={15} color={pal.primary} strokeWidth={3} />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Settings & Backups Shortcut */}
              <button
                type="button"
                onClick={() => handleMobileNav('settings')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '11px 14px',
                  borderRadius: 'var(--radius-md)',
                  background: currentView === 'settings' ? 'var(--color-leaf-light)' : 'var(--bg-surface)',
                  border: currentView === 'settings' ? '1px solid var(--color-leaf-border)' : '1px solid var(--border-light)',
                  color: currentView === 'settings' ? 'var(--color-leaf-primary)' : 'var(--text-main)',
                  textAlign: 'left'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <Settings size={17} color={currentView === 'settings' ? 'var(--color-leaf-primary)' : 'var(--text-muted)'} />
                  <div>
                    <div style={{ fontSize: '12px', fontWeight: '800' }}>Engine Settings & Backups</div>
                    <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>12h/24h format, sleep budget, JSON export & reset</div>
                  </div>
                </div>
                <ChevronRight size={15} color="var(--text-dim)" />
              </button>
            </div>
          )}

          {/* TAB 2: CHRONOMANCY FIELD GUIDE */}
          {systemTab === 'guide' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {guideSections.map((sec) => (
                <div
                  key={sec.title}
                  className="glass-card"
                  style={{ padding: '12px 14px', borderLeft: '3px solid var(--color-leaf-primary)' }}
                >
                  <div style={{ fontSize: '12px', fontWeight: '800', color: 'var(--text-main)', marginBottom: '4px' }}>
                    {sec.title}
                  </div>
                  <p style={{ fontSize: '11px', color: 'var(--text-muted)', lineHeight: 1.45 }}>
                    {sec.body}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  };

  if (isMobile) {
    return (
      <>
        {/* Sticky Mobile Top Header HUD (Tap anywhere to open Chronomancy System) */}
        <header
          role="button"
          tabIndex={0}
          onClick={() => setIsSystemOpen(true)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setIsSystemOpen(true);
            }
          }}
          aria-label="Open Chronomancy System"
          style={{
            position: 'sticky',
            top: 0,
            zIndex: 900,
            background: 'var(--bg-glass)',
            backdropFilter: 'blur(18px)',
            WebkitBackdropFilter: 'blur(18px)',
            borderBottom: '1px solid var(--border-light)',
            padding: 'calc(10px + env(safe-area-inset-top, 0px)) 14px 10px 14px',
            marginBottom: '12px',
            cursor: 'pointer'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
              <div style={{
                width: '28px',
                height: '28px',
                borderRadius: '8px',
                background: 'linear-gradient(135deg, var(--color-leaf-primary), var(--color-sun-amber))',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#000',
                flexShrink: 0
              }}>
                <Sun size={15} strokeWidth={2.5} />
              </div>
              <div style={{ minWidth: 0 }}>
                <h1 style={{ fontSize: '14px', fontWeight: '800', letterSpacing: '-0.02em', color: 'var(--text-main)', lineHeight: 1.1, display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <span>CHRONOMANCY</span>
                  <ChevronDown size={13} color="var(--text-muted)" />
                </h1>
                <div style={{ fontSize: '10px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {batteryPercent}% • {remainingMinutes}m free
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
              {/* Compact Solar/Lunar Status */}
              <div
                style={{
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--border-light)',
                  borderRadius: 'var(--radius-full)',
                  padding: '4px 9px',
                  fontSize: '10px',
                  fontWeight: '700',
                  fontFamily: 'var(--font-mono)',
                  color: solarData.isDay ? 'var(--color-sun-warm)' : 'var(--color-leaf-primary)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px'
                }}
              >
                {solarData.isDay ? (
                  <>
                    <Sun size={11} color="var(--color-sun-amber)" />
                    <span>{solarData.progressPercent}%</span>
                  </>
                ) : (
                  <>
                    <span style={{ fontSize: '11px', lineHeight: 1 }}>{lunarData.moonEmoji}</span>
                    <span>{lunarData.illumination}%</span>
                  </>
                )}
              </div>

              {/* Overdraft / Clean Run Badge */}
              {totalLeakMinutes > 0 ? (
                <div
                  style={{
                    background: 'var(--color-leak-bg)',
                    border: '1px solid var(--color-leak-border)',
                    borderRadius: 'var(--radius-full)',
                    padding: '4px 9px',
                    fontSize: '10px',
                    fontWeight: '700',
                    color: 'var(--color-leak-rust)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px'
                  }}
                >
                  <AlertTriangle size={11} />
                  <span>{totalLeakMinutes}m Debt</span>
                </div>
              ) : (
                <div style={{
                  background: 'var(--color-leaf-light)',
                  border: '1px solid var(--color-leaf-border)',
                  borderRadius: 'var(--radius-full)',
                  padding: '4px 9px',
                  fontSize: '10px',
                  fontWeight: '700',
                  color: 'var(--color-leaf-primary)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px'
                }}>
                  <CheckCircle2 size={11} />
                  <span>Clean</span>
                </div>
              )}
            </div>
          </div>

          {/* Slim 1,440m Solar Battery Progress Line */}
          <div className="solar-battery-bar" style={{ height: '3px', marginTop: '8px' }}>
            <div className="solar-battery-fill" style={{ width: `${batteryPercent}%` }} />
          </div>
        </header>

        {/* Mobile Floating 5-Tab Bottom Dock (Runway, Tasks, Construct, Grove, Audit) */}
        <nav
          aria-label="Primary Mobile Navigation"
          style={{
            position: 'fixed',
            bottom: 'calc(12px + env(safe-area-inset-bottom, 0px))',
            left: '50%',
            transform: 'translateX(-50%)',
            width: 'calc(100% - 24px)',
            maxWidth: '460px',
            background: 'var(--bg-glass-card)',
            backdropFilter: 'blur(18px)',
            WebkitBackdropFilter: 'blur(18px)',
            border: '1px solid var(--border-strong)',
            borderRadius: 'var(--radius-full)',
            padding: '6px 10px',
            display: 'grid',
            gridTemplateColumns: 'repeat(5, 1fr)',
            alignItems: 'center',
            boxShadow: 'var(--shadow-md)',
            zIndex: 1000
          }}
        >
          {/* 1. Runway */}
          <button
            type="button"
            onClick={() => handleMobileNav('runway')}
            style={{
              background: 'transparent',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '3px',
              padding: '6px 4px',
              color: currentView === 'runway' ? 'var(--color-leaf-primary)' : 'var(--text-muted)',
              fontSize: '10px',
              fontWeight: currentView === 'runway' ? '800' : '600'
            }}
          >
            <Clock size={18} strokeWidth={currentView === 'runway' ? 2.5 : 2} />
            <span>Runway</span>
          </button>

          {/* 2. Tasks & Horizons */}
          <button
            type="button"
            onClick={() => handleMobileNav('tasks')}
            style={{
              background: 'transparent',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '3px',
              padding: '6px 4px',
              color: currentView === 'tasks' ? 'var(--color-leaf-primary)' : 'var(--text-muted)',
              fontSize: '10px',
              fontWeight: currentView === 'tasks' ? '800' : '600'
            }}
          >
            <ListTodo size={18} strokeWidth={currentView === 'tasks' ? 2.5 : 2} />
            <span>Tasks</span>
          </button>

          {/* 3. Center Quick Action: Construct */}
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <button
              type="button"
              onClick={() => (onQuickAdd ? onQuickAdd() : handleMobileNav('construct'))}
              style={{
                width: '46px',
                height: '46px',
                borderRadius: '50%',
                background: currentView === 'construct'
                  ? 'var(--color-sun-amber)'
                  : 'linear-gradient(135deg, var(--color-leaf-primary), var(--color-sun-amber))',
                color: '#000',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: 'var(--shadow-glow-leaf)',
                marginTop: '-16px',
                border: '2px solid var(--bg-canvas)'
              }}
              aria-label="Construct Time Block"
              title="Construct Time Block"
            >
              <Plus size={22} strokeWidth={2.75} />
            </button>
          </div>

          {/* 4. The Grove */}
          <button
            type="button"
            onClick={() => handleMobileNav('grove')}
            style={{
              background: 'transparent',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '3px',
              padding: '6px 4px',
              color: currentView === 'grove' ? 'var(--color-leaf-primary)' : 'var(--text-muted)',
              fontSize: '10px',
              fontWeight: currentView === 'grove' ? '800' : '600'
            }}
          >
            <Trees size={18} strokeWidth={currentView === 'grove' ? 2.5 : 2} />
            <span>Grove</span>
          </button>

          {/* 5. Audit */}
          <button
            type="button"
            onClick={() => handleMobileNav('audit')}
            style={{
              background: 'transparent',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '3px',
              padding: '6px 4px',
              color: currentView === 'audit' ? 'var(--color-leaf-primary)' : 'var(--text-muted)',
              fontSize: '10px',
              fontWeight: currentView === 'audit' ? '800' : '600'
            }}
          >
            <Scale size={18} strokeWidth={currentView === 'audit' ? 2.5 : 2} />
            <span>Audit</span>
          </button>
        </nav>

        {/* Chronomancy System Window (Only visible when clicking CHRONOMANCY or the top bar) */}
        {renderSystemWindow()}
      </>
    );
  }

  // Desktop Sidebar
  return (
    <>
    <aside
      className="glass-panel"
      style={{
        width: '280px',
        minWidth: '280px',
        padding: '24px 18px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        height: 'calc(100vh - 32px)',
        position: 'sticky',
        top: '16px'
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        
        {/* Brand Header (Clickable to open Chronomancy System Window) */}
        <button
          type="button"
          onClick={() => setIsSystemOpen(true)}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            background: 'transparent',
            padding: '4px',
            borderRadius: 'var(--radius-sm)',
            textAlign: 'left',
            width: '100%'
          }}
          title="Open Chronomancy System (Theme, Colors & Guide)"
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{
              width: '40px',
              height: '40px',
              borderRadius: '12px',
              background: 'linear-gradient(135deg, var(--color-leaf-primary), var(--color-sun-amber))',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#000',
              boxShadow: 'var(--shadow-glow-leaf)'
            }}>
              <Sun size={22} strokeWidth={2.5} />
            </div>
            <div>
              <h1 style={{ fontSize: '17px', fontWeight: '800', letterSpacing: '-0.02em', color: 'var(--text-main)' }}>
                CHRONOMANCY
              </h1>
              <p style={{ fontSize: '10px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', letterSpacing: '0.04em' }}>
                SOLARPUNK TEMPORAL OS
              </p>
            </div>
          </div>
          <ChevronDown size={15} color="var(--text-muted)" />
        </button>

        {/* Navigation Items */}
        <nav style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          {navItems.map(item => {
            const { Icon } = item;
            const isActive = currentView === item.id;

            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '12px 14px',
                  borderRadius: 'var(--radius-md)',
                  background: isActive ? 'var(--color-leaf-light)' : 'transparent',
                  border: isActive ? '1px solid var(--color-leaf-border)' : '1px solid transparent',
                  color: isActive ? 'var(--color-leaf-primary)' : 'var(--text-main)',
                  textAlign: 'left',
                  transition: 'background-color 0.15s ease, border-color 0.15s ease'
                }}
              >
                <div style={{
                  color: isActive ? 'var(--color-leaf-primary)' : 'var(--text-muted)',
                  display: 'flex',
                  alignItems: 'center'
                }}>
                  <Icon size={18} strokeWidth={isActive ? 2.5 : 2} />
                </div>
                <div>
                  <div style={{ fontSize: '13px', fontWeight: isActive ? '800' : '600' }}>
                    {item.label}
                  </div>
                  <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
                    {item.desc}
                  </div>
                </div>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Sidebar Footer: Battery Gauge & OLED Toggle */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', borderTop: '1px solid var(--border-light)', paddingTop: '16px' }}>
        
        {/* 1,440 Minute Solar Battery */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', fontFamily: 'var(--font-mono)', marginBottom: '6px' }}>
            <span style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <BatteryCharging size={11} color="var(--color-leaf-primary)" />
              1,440m ALLOCATION
            </span>
            <span style={{ fontWeight: '800', color: 'var(--text-main)' }}>{batteryPercent}%</span>
          </div>
          <div className="solar-battery-bar" style={{ height: '6px' }}>
            <div className="solar-battery-fill" style={{ width: `${batteryPercent}%` }} />
          </div>
          <div style={{ fontSize: '9px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', marginTop: '4px', textAlign: 'right' }}>
            {remainingMinutes}m unallocated margin
          </div>
        </div>

        {/* Live Astronomical Circadian & Daylight Status */}
        <div style={{
          background: solarData.isDay ? 'var(--color-sun-light)' : 'rgba(46, 230, 168, 0.08)',
          border: `1px solid ${solarData.isDay ? 'var(--color-sun-amber)' : 'var(--color-leaf-primary)'}`,
          borderRadius: 'var(--radius-sm)',
          padding: '8px 10px',
          display: 'flex',
          flexDirection: 'column',
          gap: '4px'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '11px',
              fontWeight: '800',
              color: solarData.isDay ? 'var(--color-sun-warm)' : 'var(--color-leaf-primary)'
            }}>
              {solarData.isDay ? <Sun size={13} strokeWidth={2.5} /> : <span style={{ fontSize: '13px', lineHeight: 1 }}>{lunarData.moonEmoji}</span>}
              <span>{solarData.isDay ? 'Daylight Hours' : 'Night Hours'}</span>
            </span>

            <span style={{ fontSize: '10px', fontFamily: 'var(--font-mono)', fontWeight: '800', color: 'var(--text-main)' }}>
              {solarData.isDay ? `${solarData.progressPercent}% Solar Arc` : `${lunarData.illumination}% Illum`}
            </span>
          </div>

          <div style={{ fontSize: '10px', color: 'var(--text-muted)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>{solarData.isDay ? `Dusk at ${solarData.sunsetTime}` : `Dawn at ${solarData.sunriseTime}`}</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--text-main)', fontFamily: 'var(--font-mono)' }}>
              <span style={{ fontSize: '12px', lineHeight: 1 }}>{lunarData.moonEmoji}</span>
              <span>{lunarData.phaseName}</span>
            </span>
          </div>

          <div style={{ fontSize: '9px', color: 'var(--text-dim)', fontFamily: 'var(--font-mono)', borderTop: '1px dashed var(--border-light)', paddingTop: '4px', marginTop: '2px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {tzInfo.label}
          </div>
        </div>

        {/* OLED Dark / Sunlit Toggle */}
        <button
          onClick={onToggleTheme}
          style={{
            background: 'var(--bg-surface)',
            border: '1px solid var(--border-strong)',
            borderRadius: 'var(--radius-sm)',
            padding: '8px 12px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            fontSize: '11px',
            fontWeight: '800',
            color: 'var(--text-main)',
            fontFamily: 'var(--font-mono)'
          }}
        >
          {theme === 'dark' ? (
            <>
              <Moon size={14} color="var(--color-leaf-primary)" />
              <span>OLED DARK MODE</span>
            </>
          ) : (
            <>
              <Sun size={14} color="var(--color-sun-amber)" />
              <span>SUNLIT LIGHT MODE</span>
            </>
          )}
        </button>

      </div>
    </aside>
    {renderSystemWindow()}
    </>
  );
}
