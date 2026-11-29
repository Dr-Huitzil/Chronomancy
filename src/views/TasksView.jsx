// src/views/TasksView.jsx - Enterprise-Grade Project & Task Pipeline (Brainstorm -> Planned -> Runway -> Complete)

import React, { useState } from 'react';
import { 
  ListTodo, Columns3, List, Plus, ArrowRight, ArrowLeft, CheckCircle2, 
  Circle, Clock, Calendar, Tag, Trash2, Edit3, Search, Filter, 
  Sparkles, Layers, ChevronRight, Zap, Check, ShieldCheck,
  BookOpen, Award, Laptop, Briefcase, Coffee
} from 'lucide-react';
import { formatDisplayTime } from '../utils/timeUtils';

export function TasksView({
  tasks = [],
  schedule = [],
  timeFormat = '12h',
  onCreateTask,
  onUpdateTask,
  onDeleteTask,
  onAdvanceStage,
  onWeaveToRunway,
  onNavigateToRunway
}) {
  const [viewMode, setViewMode] = useState('board'); // 'board' | 'list'
  const [filterCategory, setFilterCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);

  // New task form state
  const [formTitle, setFormTitle] = useState('');
  const [formStage, setFormStage] = useState('brainstorm');
  const [formMinutes, setFormMinutes] = useState(30);
  const [formCategory, setFormCategory] = useState('Academic');
  const [formPriority, setFormPriority] = useState('medium');
  const [formNotes, setFormNotes] = useState('');

  const openCreateModal = (stage = 'brainstorm') => {
    setEditingTask(null);
    setFormTitle('');
    setFormStage(stage);
    setFormMinutes(30);
    setFormCategory('Academic');
    setFormPriority('medium');
    setFormNotes('');
    setIsCreateModalOpen(true);
  };

  const openEditModal = (task) => {
    setEditingTask(task);
    setFormTitle(task.title);
    setFormStage(task.stage);
    setFormMinutes(task.estMinutes || 30);
    setFormCategory(task.category || 'Academic');
    setFormPriority(task.priority || 'medium');
    setFormNotes(task.notes || '');
    setIsCreateModalOpen(true);
  };

  const handleSaveForm = (e) => {
    e.preventDefault();
    if (!formTitle.trim()) return;

    if (editingTask) {
      onUpdateTask({
        ...editingTask,
        title: formTitle.trim(),
        stage: formStage,
        estMinutes: Number(formMinutes),
        category: formCategory,
        priority: formPriority,
        notes: formNotes.trim(),
        completed: formStage === 'complete'
      });
    } else {
      onCreateTask({
        id: `task-${Date.now()}`,
        title: formTitle.trim(),
        stage: formStage,
        estMinutes: Number(formMinutes),
        category: formCategory,
        priority: formPriority,
        notes: formNotes.trim(),
        dueDate: null,
        completed: formStage === 'complete',
        completedAt: formStage === 'complete' ? 'Just now' : null,
        linkedBlockId: null
      });
    }

    setIsCreateModalOpen(false);
  };

  // Filter tasks
  const filteredTasks = tasks.filter(t => {
    const matchesCategory = filterCategory === 'all' || t.category === filterCategory;
    const matchesSearch = !searchQuery || 
      t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (t.notes && t.notes.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCategory && matchesSearch;
  });

  // Stages configuration
  const stages = [
    { 
      id: 'brainstorm', 
      label: 'Brainstorm & Ideas', 
      sub: 'Raw capture, unrefined thoughts',
      color: '#94a3b8', 
      borderColor: 'rgba(148, 163, 184, 0.3)',
      bg: 'rgba(148, 163, 184, 0.04)' 
    },
    { 
      id: 'planned', 
      label: 'Planned & Sized', 
      sub: 'Sized with duration, ready to slot',
      color: 'var(--color-sun-warm)', 
      borderColor: 'rgba(245, 158, 11, 0.3)',
      bg: 'rgba(245, 158, 11, 0.04)' 
    },
    { 
      id: 'in_progress', 
      label: 'In Progress / Runway', 
      sub: 'Actively weaving or scheduled today',
      color: 'var(--color-leaf-primary)', 
      borderColor: 'rgba(46, 230, 168, 0.3)',
      bg: 'rgba(46, 230, 168, 0.04)' 
    },
    { 
      id: 'complete', 
      label: 'Complete & Verified', 
      sub: 'Executed and accounted for',
      color: '#10b981', 
      borderColor: 'rgba(16, 185, 129, 0.3)',
      bg: 'rgba(16, 185, 129, 0.04)' 
    }
  ];

  // Metrics summary
  const totalTasks = tasks.length;
  const brainstormCount = tasks.filter(t => t.stage === 'brainstorm').length;
  const plannedMinutes = tasks.filter(t => t.stage === 'planned').reduce((acc, t) => acc + (t.estMinutes || 0), 0);
  const completedCount = tasks.filter(t => t.stage === 'complete' || t.completed).length;

  const getCategoryIcon = (cat) => {
    switch (cat) {
      case 'Work': return <Briefcase size={12} />;
      case 'Academic': return <BookOpen size={12} />;
      case 'Certification': return <Award size={12} />;
      case 'Project': return <Laptop size={12} />;
      default: return <Coffee size={12} />;
    }
  };

  const getPriorityBadge = (pri) => {
    let color = 'var(--text-muted)';
    let bg = 'rgba(255,255,255,0.05)';
    if (pri === 'high') {
      color = '#f87171';
      bg = 'rgba(248, 113, 113, 0.12)';
    } else if (pri === 'medium') {
      color = 'var(--color-sun-warm)';
      bg = 'rgba(245, 158, 11, 0.12)';
    }
    return (
      <span style={{
        fontSize: '9px',
        fontWeight: '700',
        color,
        background: bg,
        padding: '2px 6px',
        borderRadius: '4px',
        textTransform: 'uppercase',
        fontFamily: 'var(--font-mono)'
      }}>
        {pri}
      </span>
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '1440px', margin: '0 auto' }}>
      
      {/* 1. Header HUD & Pipeline Metrics */}
      <div className="glass-panel" style={{ padding: '20px 24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px', marginBottom: '18px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
              <div style={{
                background: 'rgba(46, 230, 168, 0.12)',
                border: '1px solid var(--border-light)',
                borderRadius: '8px',
                padding: '8px',
                color: 'var(--color-leaf-primary)'
              }}>
                <ListTodo size={22} strokeWidth={2.5} />
              </div>
              <div>
                <h1 style={{ fontSize: '20px', fontWeight: '800', color: 'var(--text-main)', letterSpacing: '-0.02em', margin: 0 }}>
                  Project & Task Pipeline
                </h1>
                <p style={{ fontSize: '11px', color: 'var(--text-muted)', margin: 0 }}>
                  Horological Workflow: Brainstorm Stage ➔ Planned & Sized ➔ Runway Execution ➔ Verified Complete
                </p>
              </div>
            </div>
          </div>

          {/* Action & View Toggles */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              display: 'flex',
              background: 'var(--bg-surface)',
              border: '1px solid var(--border-strong)',
              borderRadius: 'var(--radius-sm)',
              padding: '2px'
            }}>
              <button
                onClick={() => setViewMode('board')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  background: viewMode === 'board' ? 'var(--bg-surface-elevated)' : 'transparent',
                  border: 'none',
                  color: viewMode === 'board' ? 'var(--color-leaf-primary)' : 'var(--text-muted)',
                  borderRadius: '4px',
                  padding: '6px 12px',
                  fontSize: '11px',
                  fontWeight: '700',
                  cursor: 'pointer'
                }}
              >
                <Columns3 size={13} />
                <span>Board View</span>
              </button>
              <button
                onClick={() => setViewMode('list')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  background: viewMode === 'list' ? 'var(--bg-surface-elevated)' : 'transparent',
                  border: 'none',
                  color: viewMode === 'list' ? 'var(--color-leaf-primary)' : 'var(--text-muted)',
                  borderRadius: '4px',
                  padding: '6px 12px',
                  fontSize: '11px',
                  fontWeight: '700',
                  cursor: 'pointer'
                }}
              >
                <List size={13} />
                <span>List View</span>
              </button>
            </div>

            <button
              onClick={() => openCreateModal('brainstorm')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                background: 'var(--color-leaf-primary)',
                border: 'none',
                color: '#000000',
                borderRadius: 'var(--radius-sm)',
                padding: '7px 14px',
                fontSize: '11px',
                fontWeight: '800',
                cursor: 'pointer',
                fontFamily: 'var(--font-mono)'
              }}
            >
              <Plus size={14} strokeWidth={3} />
              <span>+ NEW TASK</span>
            </button>
          </div>
        </div>

        {/* Pipeline Metrics Counters */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: '12px',
          borderTop: '1px solid var(--border-light)',
          paddingTop: '14px'
        }}>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: '10px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', textTransform: 'uppercase' }}>
              Total In Pipeline
            </span>
            <span style={{ fontSize: '18px', fontWeight: '800', color: 'var(--text-main)', fontFamily: 'var(--font-mono)' }}>
              {totalTasks} <span style={{ fontSize: '11px', color: 'var(--text-dim)', fontWeight: '400' }}>records</span>
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: '10px', color: '#94a3b8', fontFamily: 'var(--font-mono)', textTransform: 'uppercase' }}>
              1. Brainstorm Pool
            </span>
            <span style={{ fontSize: '18px', fontWeight: '800', color: '#cbd5e1', fontFamily: 'var(--font-mono)' }}>
              {brainstormCount} <span style={{ fontSize: '11px', color: 'var(--text-dim)', fontWeight: '400' }}>uncommitted</span>
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: '10px', color: 'var(--color-sun-warm)', fontFamily: 'var(--font-mono)', textTransform: 'uppercase' }}>
              2. Planned Demand
            </span>
            <span style={{ fontSize: '18px', fontWeight: '800', color: 'var(--color-sun-warm)', fontFamily: 'var(--font-mono)' }}>
              {plannedMinutes}m <span style={{ fontSize: '11px', color: 'var(--text-dim)', fontWeight: '400' }}>({(plannedMinutes / 60).toFixed(1)}h runway cost)</span>
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: '10px', color: '#10b981', fontFamily: 'var(--font-mono)', textTransform: 'uppercase' }}>
              4. Completed
            </span>
            <span style={{ fontSize: '18px', fontWeight: '800', color: '#10b981', fontFamily: 'var(--font-mono)' }}>
              {completedCount} <span style={{ fontSize: '11px', color: 'var(--text-dim)', fontWeight: '400' }}>archived</span>
            </span>
          </div>
        </div>
      </div>

      {/* 2. Filter & Search Controls */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        {/* Category Pills */}
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          {['all', 'Academic', 'Certification', 'Project', 'Work', 'Life'].map(cat => (
            <button
              key={cat}
              onClick={() => setFilterCategory(cat)}
              style={{
                background: filterCategory === cat ? 'var(--color-leaf-light)' : 'var(--bg-surface)',
                border: `1px solid ${filterCategory === cat ? 'var(--color-leaf-primary)' : 'var(--border-light)'}`,
                borderRadius: 'var(--radius-full)',
                padding: '4px 12px',
                fontSize: '11px',
                fontWeight: filterCategory === cat ? '800' : '500',
                color: filterCategory === cat ? 'var(--color-leaf-primary)' : 'var(--text-muted)',
                cursor: 'pointer'
              }}
            >
              {cat === 'all' ? 'All Categories' : cat}
            </button>
          ))}
        </div>

        {/* Search Bar */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          background: 'var(--bg-surface)',
          border: '1px solid var(--border-light)',
          borderRadius: 'var(--radius-sm)',
          padding: '6px 10px',
          minWidth: '220px'
        }}>
          <Search size={13} color="var(--text-muted)" />
          <input
            type="text"
            placeholder="Search tasks & notes..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              background: 'transparent',
              border: 'none',
              outline: 'none',
              color: 'var(--text-main)',
              fontSize: '11px',
              width: '100%'
            }}
          />
        </div>
      </div>

      {/* 3. Board View (Kanban 4-Stage Columns) */}
      {viewMode === 'board' && (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, minmax(280px, 1fr))',
          gap: '16px',
          overflowX: 'auto',
          paddingBottom: '16px',
          alignItems: 'start'
        }}>
          {stages.map(stage => {
            const stageTasks = filteredTasks.filter(t => t.stage === stage.id);
            const totalStageMinutes = stageTasks.reduce((acc, t) => acc + (t.estMinutes || 0), 0);

            return (
              <div
                key={stage.id}
                className="glass-panel"
                style={{
                  background: stage.bg,
                  border: `1px solid ${stage.borderColor}`,
                  borderRadius: 'var(--radius-md)',
                  padding: '14px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                  minHeight: '520px'
                }}
              >
                {/* Column Header */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-light)', paddingBottom: '10px' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span style={{ fontSize: '12px', fontWeight: '800', color: stage.color, fontFamily: 'var(--font-mono)', letterSpacing: '0.02em' }}>
                        {stage.label}
                      </span>
                      <span style={{
                        fontSize: '10px',
                        fontWeight: '700',
                        color: 'var(--text-main)',
                        background: 'var(--bg-surface-elevated)',
                        padding: '1px 6px',
                        borderRadius: 'var(--radius-full)',
                        fontFamily: 'var(--font-mono)'
                      }}>
                        {stageTasks.length}
                      </span>
                    </div>
                    <div style={{ fontSize: '9px', color: 'var(--text-muted)', marginTop: '2px' }}>
                      {stage.sub}
                    </div>
                  </div>

                  {totalStageMinutes > 0 && (
                    <span style={{ fontSize: '10px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                      {totalStageMinutes}m
                    </span>
                  )}
                </div>

                {/* Task Cards List */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', flex: 1 }}>
                  {stageTasks.length === 0 ? (
                    <div style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: '36px 12px',
                      color: 'var(--text-dim)',
                      fontSize: '11px',
                      fontStyle: 'italic',
                      textAlign: 'center'
                    }}>
                      No tasks in this stage
                    </div>
                  ) : (
                    stageTasks.map(task => (
                      <div
                        key={task.id}
                        className="glass-card"
                        style={{
                          padding: '12px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '8px',
                          borderLeft: `3px solid ${stage.color}`,
                          transition: 'transform 0.15s ease, border-color 0.15s ease'
                        }}
                      >
                        {/* Title & Stage Toggle */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                          <span style={{
                            fontSize: '12px',
                            fontWeight: '700',
                            color: task.completed ? 'var(--text-muted)' : 'var(--text-main)',
                            textDecoration: task.completed ? 'line-through' : 'none',
                            lineHeight: 1.4
                          }}>
                            {task.title}
                          </span>

                          <button
                            onClick={() => openEditModal(task)}
                            style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '2px' }}
                            title="Edit task"
                          >
                            <Edit3 size={11} />
                          </button>
                        </div>

                        {/* Notes preview if any */}
                        {task.notes && (
                          <div style={{ fontSize: '10px', color: 'var(--text-muted)', lineHeight: 1.3, maxHeight: '36px', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {task.notes}
                          </div>
                        )}

                        {/* Metadata row: Category, Priority, Duration */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '2px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '4px',
                              fontSize: '10px',
                              color: 'var(--text-muted)',
                              background: 'var(--bg-surface)',
                              padding: '2px 6px',
                              borderRadius: '4px'
                            }}>
                              {getCategoryIcon(task.category)}
                              <span>{task.category}</span>
                            </span>
                            {getPriorityBadge(task.priority)}
                          </div>

                          <span style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '3px',
                            fontSize: '10px',
                            fontWeight: '700',
                            color: 'var(--text-main)',
                            fontFamily: 'var(--font-mono)'
                          }}>
                            <Clock size={10} color="var(--color-sun-warm)" />
                            {task.estMinutes}m
                          </span>
                        </div>

                        {/* Stage Progression & Action Buttons */}
                        <div style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          borderTop: '1px solid var(--border-light)',
                          paddingTop: '8px',
                          marginTop: '4px'
                        }}>
                          {/* Left action (back) */}
                          {stage.id !== 'brainstorm' ? (
                            <button
                              onClick={() => {
                                const prevStage = stage.id === 'complete' ? 'in_progress' : stage.id === 'in_progress' ? 'planned' : 'brainstorm';
                                onAdvanceStage(task.id, prevStage);
                              }}
                              style={{
                                background: 'transparent',
                                border: 'none',
                                color: 'var(--text-dim)',
                                fontSize: '10px',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '2px'
                              }}
                            >
                              <ArrowLeft size={10} />
                              <span>Back</span>
                            </button>
                          ) : (
                            <button
                              onClick={() => onDeleteTask(task.id)}
                              style={{
                                background: 'transparent',
                                border: 'none',
                                color: 'var(--text-dim)',
                                fontSize: '10px',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '2px'
                              }}
                            >
                              <Trash2 size={10} />
                              <span>Delete</span>
                            </button>
                          )}

                          {/* Right action (advance or weave) */}
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            {stage.id === 'planned' && (
                              <button
                                onClick={() => onWeaveToRunway(task)}
                                style={{
                                  background: 'var(--color-sun-light)',
                                  border: '1px solid var(--color-sun-amber)',
                                  color: 'var(--color-sun-warm)',
                                  borderRadius: '4px',
                                  padding: '3px 8px',
                                  fontSize: '10px',
                                  fontWeight: '700',
                                  cursor: 'pointer',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '4px',
                                  fontFamily: 'var(--font-mono)'
                                }}
                                title="Slot onto today's 1,440m Runway"
                              >
                                <Zap size={10} />
                                <span>WEAVE</span>
                              </button>
                            )}

                            {stage.id !== 'complete' ? (
                              <button
                                onClick={() => {
                                  const nextStage = stage.id === 'brainstorm' ? 'planned' : stage.id === 'planned' ? 'in_progress' : 'complete';
                                  onAdvanceStage(task.id, nextStage);
                                }}
                                style={{
                                  background: 'var(--bg-surface-elevated)',
                                  border: '1px solid var(--border-strong)',
                                  color: 'var(--text-main)',
                                  borderRadius: '4px',
                                  padding: '3px 8px',
                                  fontSize: '10px',
                                  fontWeight: '700',
                                  cursor: 'pointer',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '4px'
                                }}
                              >
                                <span>{stage.id === 'in_progress' ? 'Complete' : 'Advance'}</span>
                                <ArrowRight size={10} />
                              </button>
                            ) : (
                              <span style={{ fontSize: '10px', color: '#10b981', display: 'flex', alignItems: 'center', gap: '3px' }}>
                                <Check size={11} strokeWidth={3} />
                                <span>Archived</span>
                              </span>
                            )}
                          </div>
                        </div>

                      </div>
                    ))
                  )}
                </div>

                {/* Quick Add Button per Column */}
                <button
                  onClick={() => openCreateModal(stage.id)}
                  style={{
                    background: 'transparent',
                    border: '1px dashed var(--border-light)',
                    borderRadius: 'var(--radius-sm)',
                    padding: '8px',
                    color: 'var(--text-muted)',
                    fontSize: '11px',
                    fontWeight: '700',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px'
                  }}
                >
                  <Plus size={12} />
                  <span>Add to {stage.label.split(' ')[0]}</span>
                </button>

              </div>
            );
          })}
        </div>
      )}

      {/* 4. List View (Linear / High-Density Table) */}
      {viewMode === 'list' && (
        <div className="glass-panel" style={{ padding: '0', overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '11px' }}>
            <thead>
              <tr style={{ background: 'var(--bg-surface)', borderBottom: '1px solid var(--border-light)', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: '10px', textTransform: 'uppercase' }}>
                <th style={{ padding: '12px 14px', width: '36px' }}>Status</th>
                <th style={{ padding: '12px 14px' }}>Task & Notes</th>
                <th style={{ padding: '12px 14px', width: '140px' }}>Stage</th>
                <th style={{ padding: '12px 14px', width: '120px' }}>Category</th>
                <th style={{ padding: '12px 14px', width: '90px' }}>Priority</th>
                <th style={{ padding: '12px 14px', width: '80px', textAlign: 'right' }}>Est. Time</th>
                <th style={{ padding: '12px 14px', width: '160px', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredTasks.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ padding: '36px', textAlign: 'center', color: 'var(--text-dim)', fontStyle: 'italic' }}>
                    No matching tasks found.
                  </td>
                </tr>
              ) : (
                filteredTasks.map(task => {
                  const stageObj = stages.find(s => s.id === task.stage) || stages[0];
                  return (
                    <tr
                      key={task.id}
                      style={{
                        borderBottom: '1px solid var(--border-light)',
                        background: task.completed ? 'rgba(255,255,255,0.01)' : 'transparent',
                        transition: 'background 0.15s ease'
                      }}
                    >
                      {/* Status Checkbox */}
                      <td style={{ padding: '12px 14px' }}>
                        <button
                          onClick={() => onAdvanceStage(task.id, task.completed ? 'planned' : 'complete')}
                          style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: 0, color: task.completed ? '#10b981' : 'var(--text-dim)' }}
                        >
                          {task.completed ? <CheckCircle2 size={16} /> : <Circle size={16} />}
                        </button>
                      </td>

                      {/* Title & Notes */}
                      <td style={{ padding: '12px 14px' }}>
                        <div style={{
                          fontWeight: '700',
                          color: task.completed ? 'var(--text-muted)' : 'var(--text-main)',
                          textDecoration: task.completed ? 'line-through' : 'none',
                          marginBottom: task.notes ? '3px' : 0
                        }}>
                          {task.title}
                        </div>
                        {task.notes && (
                          <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
                            {task.notes}
                          </div>
                        )}
                      </td>

                      {/* Stage Selector Dropdown */}
                      <td style={{ padding: '12px 14px' }}>
                        <select
                          value={task.stage}
                          onChange={(e) => onAdvanceStage(task.id, e.target.value)}
                          style={{
                            background: 'var(--bg-surface)',
                            border: `1px solid ${stageObj.borderColor}`,
                            borderRadius: '4px',
                            color: stageObj.color,
                            fontSize: '10px',
                            fontWeight: '700',
                            padding: '3px 6px',
                            fontFamily: 'var(--font-mono)',
                            cursor: 'pointer'
                          }}
                        >
                          <option value="brainstorm">1. Brainstorm</option>
                          <option value="planned">2. Planned</option>
                          <option value="in_progress">3. In Progress</option>
                          <option value="complete">4. Complete</option>
                        </select>
                      </td>

                      {/* Category */}
                      <td style={{ padding: '12px 14px' }}>
                        <span style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          color: 'var(--text-muted)',
                          fontSize: '10px'
                        }}>
                          {getCategoryIcon(task.category)}
                          <span>{task.category}</span>
                        </span>
                      </td>

                      {/* Priority */}
                      <td style={{ padding: '12px 14px' }}>
                        {getPriorityBadge(task.priority)}
                      </td>

                      {/* Est. Time */}
                      <td style={{ padding: '12px 14px', textAlign: 'right', fontFamily: 'var(--font-mono)', fontWeight: '700', color: 'var(--text-main)' }}>
                        {task.estMinutes}m
                      </td>

                      {/* Actions */}
                      <td style={{ padding: '12px 14px', textAlign: 'right' }}>
                        <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '8px' }}>
                          {task.stage === 'planned' && (
                            <button
                              onClick={() => onWeaveToRunway(task)}
                              style={{
                                background: 'var(--color-sun-light)',
                                border: '1px solid var(--color-sun-amber)',
                                color: 'var(--color-sun-warm)',
                                borderRadius: '4px',
                                padding: '3px 8px',
                                fontSize: '10px',
                                fontWeight: '700',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '3px',
                                fontFamily: 'var(--font-mono)'
                              }}
                            >
                              <Zap size={10} />
                              <span>WEAVE</span>
                            </button>
                          )}
                          <button
                            onClick={() => openEditModal(task)}
                            style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '3px' }}
                            title="Edit"
                          >
                            <Edit3 size={12} />
                          </button>
                          <button
                            onClick={() => onDeleteTask(task.id)}
                            style={{ background: 'transparent', border: 'none', color: 'var(--text-dim)', cursor: 'pointer', padding: '3px' }}
                            title="Delete"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* 5. Create / Edit Task Modal */}
      {isCreateModalOpen && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.85)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '16px'
        }}>
          <div className="glass-panel" style={{
            width: '100%',
            maxWidth: '460px',
            padding: '24px',
            border: '1px solid var(--border-strong)',
            borderRadius: 'var(--radius-md)'
          }}>
            <h2 style={{ fontSize: '16px', fontWeight: '800', color: 'var(--text-main)', marginBottom: '16px' }}>
              {editingTask ? 'Edit Task Record' : 'Capture New Task'}
            </h2>

            <form onSubmit={handleSaveForm} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {/* Title */}
              <div>
                <label style={{ display: 'block', fontSize: '10px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', textTransform: 'uppercase', marginBottom: '4px' }}>
                  Task Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. CS 301 Memoization Proof or ThreadKeeper Schema"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  style={{
                    width: '100%',
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border-strong)',
                    borderRadius: 'var(--radius-sm)',
                    padding: '8px 12px',
                    color: 'var(--text-main)',
                    fontSize: '12px'
                  }}
                />
              </div>

              {/* Stage & Priority */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '10px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', textTransform: 'uppercase', marginBottom: '4px' }}>
                    Stage
                  </label>
                  <select
                    value={formStage}
                    onChange={(e) => setFormStage(e.target.value)}
                    style={{
                      width: '100%',
                      background: 'var(--bg-surface)',
                      border: '1px solid var(--border-strong)',
                      borderRadius: 'var(--radius-sm)',
                      padding: '8px',
                      color: 'var(--text-main)',
                      fontSize: '11px'
                    }}
                  >
                    <option value="brainstorm">1. Brainstorm</option>
                    <option value="planned">2. Planned</option>
                    <option value="in_progress">3. In Progress</option>
                    <option value="complete">4. Complete</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '10px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', textTransform: 'uppercase', marginBottom: '4px' }}>
                    Priority
                  </label>
                  <select
                    value={formPriority}
                    onChange={(e) => setFormPriority(e.target.value)}
                    style={{
                      width: '100%',
                      background: 'var(--bg-surface)',
                      border: '1px solid var(--border-strong)',
                      borderRadius: 'var(--radius-sm)',
                      padding: '8px',
                      color: 'var(--text-main)',
                      fontSize: '11px'
                    }}
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
              </div>

              {/* Category & Minutes */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '10px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', textTransform: 'uppercase', marginBottom: '4px' }}>
                    Category
                  </label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    style={{
                      width: '100%',
                      background: 'var(--bg-surface)',
                      border: '1px solid var(--border-strong)',
                      borderRadius: 'var(--radius-sm)',
                      padding: '8px',
                      color: 'var(--text-main)',
                      fontSize: '11px'
                    }}
                  >
                    <option value="Academic">Academic</option>
                    <option value="Certification">Certification</option>
                    <option value="Project">Project</option>
                    <option value="Work">Work</option>
                    <option value="Life">Life</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '10px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', textTransform: 'uppercase', marginBottom: '4px' }}>
                    Est. Duration ({formMinutes}m)
                  </label>
                  <div style={{ display: 'flex', gap: '4px' }}>
                    {[15, 30, 45, 60, 90].map(mins => (
                      <button
                        key={mins}
                        type="button"
                        onClick={() => setFormMinutes(mins)}
                        style={{
                          flex: 1,
                          background: formMinutes === mins ? 'var(--color-sun-warm)' : 'var(--bg-surface)',
                          color: formMinutes === mins ? '#000' : 'var(--text-muted)',
                          border: '1px solid var(--border-strong)',
                          borderRadius: '4px',
                          padding: '6px 2px',
                          fontSize: '10px',
                          fontWeight: '700',
                          cursor: 'pointer',
                          fontFamily: 'var(--font-mono)'
                        }}
                      >
                        {mins}m
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Notes */}
              <div>
                <label style={{ display: 'block', fontSize: '10px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', textTransform: 'uppercase', marginBottom: '4px' }}>
                  Execution Notes / Scope
                </label>
                <textarea
                  rows="3"
                  placeholder="Additional context, sub-steps, or links..."
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  style={{
                    width: '100%',
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border-strong)',
                    borderRadius: 'var(--radius-sm)',
                    padding: '8px 12px',
                    color: 'var(--text-main)',
                    fontSize: '11px',
                    resize: 'vertical'
                  }}
                />
              </div>

              {/* Action Buttons */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '10px' }}>
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  style={{
                    background: 'transparent',
                    border: '1px solid var(--border-strong)',
                    color: 'var(--text-muted)',
                    borderRadius: 'var(--radius-sm)',
                    padding: '8px 14px',
                    fontSize: '11px',
                    fontWeight: '700',
                    cursor: 'pointer'
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{
                    background: 'var(--color-leaf-primary)',
                    border: 'none',
                    color: '#000000',
                    borderRadius: 'var(--radius-sm)',
                    padding: '8px 18px',
                    fontSize: '11px',
                    fontWeight: '800',
                    cursor: 'pointer',
                    fontFamily: 'var(--font-mono)'
                  }}
                >
                  {editingTask ? 'SAVE CHANGES' : 'CREATE TASK'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
