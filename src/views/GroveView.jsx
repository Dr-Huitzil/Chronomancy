// src/views/GroveView.jsx - Dedicated Focus Arboretum & Persistent Specimen Engine

import React, { useState } from 'react';
import {
  Trees, TreePine, TreeDeciduous, Sprout, AlertOctagon, Flame,
  BookMarked, Code2, ScrollText, ShieldAlert, Play, Pause, Check, XOctagon
} from 'lucide-react';
import { getFocusSessionElapsedMs } from '../utils/chronomancyEngine';

export function GroveView({
  grove,
  activeFocusSession,
  focusNowMs = Date.now(),
  onStartFocusSession,
  onToggleFocusSession,
  onCompleteFocusSession,
  onAbandonFocusSession
}) {
  const { trees, grindStats } = grove;

  const [targetMinutes, setTargetMinutes] = useState(25);
  const [sessionTitle, setSessionTitle] = useState('Deep Study Block');
  const [sessionType, setSessionType] = useState('study');

  const elapsedMs = activeFocusSession ? getFocusSessionElapsedMs(activeFocusSession, focusNowMs) : 0;
  const elapsedSecs = Math.floor(elapsedMs / 1000);
  const effectiveTargetMins = activeFocusSession?.targetMinutes || targetMinutes;
  const totalSeconds = effectiveTargetMins * 60;
  const isCountdown = (activeFocusSession?.mode || 'countdown') === 'countdown';
  const displaySecs = activeFocusSession
    ? (isCountdown ? Math.max(0, totalSeconds - elapsedSecs) : elapsedSecs)
    : totalSeconds;

  const progressPct = activeFocusSession
    ? (isCountdown ? Math.min(100, Math.round((elapsedSecs / totalSeconds) * 100)) : Math.min(100, Math.round((elapsedSecs / 3600) * 100)))
    : 0;
  const estXp = Math.max(15, Math.round((effectiveTargetMins / 15) * 35));

  const formatTimer = (secs) => {
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    if (h > 0) return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const renderFloraIcon = (tree) => {
    if (tree.status === 'withered') {
      return <AlertOctagon size={32} color="var(--color-leak-rust)" />;
    }
    if (tree.iconType === 'tree-pine') {
      return <TreePine size={32} color="var(--color-leaf-primary)" />;
    }
    if (tree.iconType === 'sprout') {
      return <Sprout size={32} color="var(--color-sun-amber)" />;
    }
    return <TreeDeciduous size={32} color="var(--color-leaf-primary)" />;
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '1100px', margin: '0 auto', width: '100%' }}>
      
      {/* View Header Bar */}
      <div className="glass-panel view-header-panel" style={{ padding: '20px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h2 style={{ fontSize: '20px', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Trees size={22} color="var(--color-leaf-primary)" />
            THE GROVE
          </h2>
          <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
            Focus arboretum, biospheric growth metrics, and RPG attribute progression
          </p>
        </div>

        <div style={{
          background: 'var(--color-leaf-light)',
          border: '1px solid var(--color-leaf-border)',
          borderRadius: 'var(--radius-sm)',
          padding: '6px 14px',
          fontSize: '12px',
          fontWeight: '800',
          color: 'var(--color-leaf-primary)',
          display: 'flex',
          alignItems: 'center',
          gap: '6px'
        }}>
          <Flame size={15} color="var(--color-sun-amber)" />
          <span>{grindStats.streakDays}-DAY CLEAN RUN STREAK</span>
        </div>
      </div>

      {/* Persistent Focus Session Banner */}
      <div className="glass-card" style={{ padding: '18px', border: activeFocusSession ? '1.5px solid var(--color-leaf-primary)' : '1px solid var(--color-sun-amber)', background: activeFocusSession ? 'var(--color-leaf-light)' : 'var(--color-sun-light)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '12px' }}>
          <div style={{ flex: '1 1 240px', minWidth: 0 }}>
            <span style={{ fontSize: '13px', fontWeight: '800', color: activeFocusSession ? 'var(--color-leaf-primary)' : 'var(--color-sun-warm)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Sprout size={18} color={activeFocusSession ? 'var(--color-leaf-primary)' : 'var(--color-sun-warm)'} />
              {activeFocusSession ? `GROWING SPECIMEN: ${activeFocusSession.title}` : 'PLANT FOCUS SPECIMEN'}
            </span>

            {!activeFocusSession ? (
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '8px' }}>
                <input
                  type="text"
                  value={sessionTitle}
                  onChange={(e) => setSessionTitle(e.target.value)}
                  placeholder="Focus session title..."
                  style={{
                    flex: '1 1 160px',
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border-strong)',
                    borderRadius: 'var(--radius-sm)',
                    padding: '6px 10px',
                    color: 'var(--text-main)',
                    fontSize: '12px',
                    fontWeight: '600'
                  }}
                />
                <select
                  value={sessionType}
                  onChange={(e) => setSessionType(e.target.value)}
                  style={{
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border-strong)',
                    borderRadius: 'var(--radius-sm)',
                    padding: '6px 10px',
                    color: 'var(--text-main)',
                    fontSize: '11px',
                    fontWeight: '700'
                  }}
                >
                  <option value="study">Study (INT)</option>
                  <option value="project">Engineering (DEX)</option>
                  <option value="cert">Cert Craft (WIS)</option>
                </select>
                <div style={{ display: 'flex', gap: '4px' }}>
                  {[15, 25, 50, 90].map(m => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setTargetMinutes(m)}
                      style={{
                        background: targetMinutes === m ? 'var(--color-sun-amber)' : 'var(--bg-surface)',
                        color: targetMinutes === m ? '#000' : 'var(--text-muted)',
                        border: '1px solid var(--border-light)',
                        borderRadius: '4px',
                        padding: '5px 8px',
                        fontSize: '11px',
                        fontWeight: '800',
                        fontFamily: 'var(--font-mono)'
                      }}
                    >
                      {m}m
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <p style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '3px' }}>
                {isCountdown ? `Target: ${effectiveTargetMins}m uninterrupted focus — persists across views` : 'Open chronometer running across views'}
              </p>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '16px', fontFamily: 'var(--font-mono)', fontWeight: '800', color: activeFocusSession ? 'var(--color-leaf-primary)' : 'var(--color-sun-warm)' }}>
              {formatTimer(displaySecs)}{isCountdown ? ` / ${effectiveTargetMins}:00` : ''}
            </span>

            {!activeFocusSession ? (
              <button
                type="button"
                onClick={() => onStartFocusSession && onStartFocusSession({
                  title: sessionTitle.trim() || 'Focused Grove Session',
                  type: sessionType,
                  mode: 'countdown',
                  targetMinutes
                })}
                style={{
                  background: 'var(--color-leaf-primary)',
                  color: '#000',
                  padding: '7px 14px',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: '11px',
                  fontWeight: '800',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                <Play size={13} />
                <span>Plant & Start</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={onToggleFocusSession}
                  style={{
                    background: activeFocusSession.isRunning ? 'var(--color-sun-warm)' : 'var(--color-leaf-primary)',
                    color: '#000',
                    padding: '7px 14px',
                    borderRadius: 'var(--radius-sm)',
                    fontSize: '11px',
                    fontWeight: '800',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  {activeFocusSession.isRunning ? <Pause size={13} /> : <Play size={13} />}
                  <span>{activeFocusSession.isRunning ? 'Pause' : 'Resume'}</span>
                </button>
                <button
                  type="button"
                  onClick={onCompleteFocusSession}
                  style={{
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--color-leaf-primary)',
                    color: 'var(--color-leaf-primary)',
                    padding: '7px 10px',
                    borderRadius: 'var(--radius-sm)',
                    fontSize: '11px',
                    fontWeight: '800',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px'
                  }}
                >
                  <Check size={13} />
                  <span>Bloom Now</span>
                </button>
                <button
                  type="button"
                  onClick={onAbandonFocusSession}
                  style={{
                    background: 'var(--color-leak-bg)',
                    border: '1px solid var(--color-leak-border)',
                    color: 'var(--color-leak-rust)',
                    padding: '7px 10px',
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

        <div className="solar-battery-bar" style={{ height: '10px' }}>
          <div className="solar-battery-fill" style={{ width: `${progressPct}%`, background: 'linear-gradient(90deg, var(--color-sun-amber), var(--color-leaf-primary))' }} />
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginTop: '10px', fontSize: '11px', color: 'var(--text-muted)' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <ShieldAlert size={14} color="var(--color-leak-rust)" />
            Anti-Doomscroll Law: Abandoning an active session withers this plant into a permanent dead stump.
          </span>
          <span style={{ fontFamily: 'var(--font-mono)', fontWeight: '700', color: 'var(--color-leaf-primary)' }}>
            +{estXp} XP on completion
          </span>
        </div>
      </div>

      {/* Two Column Grid: Today's Garden Plot & RPG Grind Attributes */}
      <div className="grid-auto-cards">
        
        {/* Today's Flora Plot */}
        <div className="glass-panel section-panel" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ fontSize: '14px', fontWeight: '800', color: 'var(--text-main)' }}>
              TODAY'S BIOSPHERE PLOT
            </h3>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
              {trees.filter(t => t.status !== 'withered').length} Healthy • {trees.filter(t => t.status === 'withered').length} Withered
            </span>
          </div>

          {trees.length === 0 ? (
            <div style={{ padding: '32px 14px', textAlign: 'center', color: 'var(--text-dim)', fontSize: '12px', border: '1px dashed var(--border-light)', borderRadius: 'var(--radius-sm)' }}>
              No specimens planted yet. Complete a focus block or start a timer above.
            </div>
          ) : (
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))',
              gap: '12px'
            }}>
              {trees.map((tree) => {
                const isWithered = tree.status === 'withered';
                const isGrowing = tree.status === 'growing';

                return (
                  <div
                    key={tree.id}
                    className="glass-card"
                    style={{
                      padding: '16px 12px',
                      textAlign: 'center',
                      border: isWithered ? '1px solid var(--color-leak-border)' : isGrowing ? '1px solid var(--color-sun-amber)' : '1px solid var(--border-light)',
                      background: isWithered ? 'var(--color-leak-bg)' : 'var(--bg-surface)'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '8px' }}>
                      {renderFloraIcon(tree)}
                    </div>
                    <div style={{ fontSize: '12px', fontWeight: '800', color: isWithered ? 'var(--color-leak-rust)' : 'var(--text-main)' }}>
                      {tree.name}
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
                      {tree.category}
                    </div>
                    <div style={{ fontSize: '10px', color: 'var(--text-dim)', fontFamily: 'var(--font-mono)' }}>
                      {tree.minutes} min logged
                    </div>
                    <div style={{
                      fontSize: '11px',
                      fontWeight: '800',
                      fontFamily: 'var(--font-mono)',
                      color: isWithered ? 'var(--color-leak-rust)' : 'var(--color-leaf-primary)',
                      marginTop: '6px'
                    }}>
                      {tree.xp > 0 ? `+${tree.xp} XP` : `${tree.xp} XP`}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* RPG Grind Attributes Sheet */}
        <div className="glass-panel section-panel" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <h3 style={{ fontSize: '14px', fontWeight: '800', color: 'var(--text-main)', letterSpacing: '0.04em' }}>
            RPG GRIND ATTRIBUTES
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {[
              { key: 'int', title: 'INT (Classes & Syllabi)', Icon: BookMarked, color: 'var(--color-leaf-primary)', data: grindStats.int },
              { key: 'dex', title: 'DEX (Coding & Engineering)', Icon: Code2, color: 'var(--color-sun-amber)', data: grindStats.dex },
              { key: 'wis', title: 'WIS (Certifications & Deep Craft)', Icon: ScrollText, color: 'var(--color-transit-terracotta)', data: grindStats.wis }
            ].map(attr => {
              const { Icon, data: stat } = attr;
              const pct = Math.min(100, Math.round((stat.currentXp / stat.nextLevelXp) * 100));
              return (
                <div key={attr.key} className="glass-card" style={{ padding: '14px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                    <span style={{ fontWeight: '700', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Icon size={16} color={attr.color} />
                      {attr.title}
                    </span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', fontWeight: '700', color: attr.color }}>
                      Level {stat.level}
                    </span>
                  </div>
                  <div className="solar-battery-bar" style={{ height: '7px' }}>
                    <div className="solar-battery-fill" style={{ width: `${pct}%` }} />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: 'var(--text-muted)', marginTop: '4px', fontFamily: 'var(--font-mono)' }}>
                    <span>{stat.currentXp} XP</span>
                    <span>{stat.nextLevelXp} XP to Level {stat.level + 1}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

      </div>
    </div>
  );
}
