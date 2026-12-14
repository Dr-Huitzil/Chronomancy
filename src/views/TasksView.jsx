// src/views/TasksView.jsx - Enterprise-Grade Project & Task Pipeline (Brainstorm -> Planned -> Runway -> Complete)

import React, { useState } from 'react';
import { 
  ListTodo, Columns3, List, Plus, ArrowRight, ArrowLeft, CheckCircle2, 
  Circle, Clock, Trash2, Edit3, Search, Zap, Check, Compass,
  BookOpen, Award, Laptop, Briefcase, Coffee, GraduationCap
} from 'lucide-react';
import { formatDueDateLabel } from '../utils/chronomancyEngine';

export function TasksView({
  tasks = [],
  schedule = [],
  academics = [],
  certifications = [],
  chillingProjects = [],
  timeFormat = '12h',
  isMobile = false,
  onCreateTask,
  onUpdateTask,
  onDeleteTask,
  onAdvanceStage,
  onWeaveToRunway,
  onScheduleAssignment,
  onNavigateToRunway
}) {
  const [viewMode, setViewMode] = useState('board'); // 'board' | 'list' | 'horizons'
  const [mobileStage, setMobileStage] = useState('planned');
  const [filterCategory, setFilterCategory] = useState('all');
  const [partnerFilter, setPartnerFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);

  // New task form state
  const [formTitle, setFormTitle] = useState('');
  const [formStage, setFormStage] = useState('brainstorm');
  const [formMinutes, setFormMinutes] = useState(30);
  const [formCategory, setFormCategory] = useState('Academic');
  const [formPriority, setFormPriority] = useState('medium');
  const [formDueDate, setFormDueDate] = useState('');
  const [formNotes, setFormNotes] = useState('');

  const openCreateModal = (stage = 'brainstorm') => {
    setEditingTask(null);
    setFormTitle('');
    setFormStage(stage);
    setFormMinutes(30);
    setFormCategory('Academic');
    setFormPriority('medium');
    setFormDueDate('');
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
    setFormDueDate(task.dueDate && /^\d{4}-\d{2}-\d{2}$/.test(task.dueDate) ? task.dueDate : '');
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
        dueDate: formDueDate || null,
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
        dueDate: formDueDate || null,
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

  // Metrics summary (exclude partner-owned tasks from personal runway demand)
  const totalTasks = tasks.length;
  const brainstormCount = tasks.filter(t => t.stage === 'brainstorm').length;
  const plannedMinutes = tasks.filter(t => t.stage === 'planned' && t.owner !== 'Partner').reduce((acc, t) => acc + (t.estMinutes || 0), 0);
  const completedCount = tasks.filter(t => t.stage === 'complete' || t.completed).length;

  const filteredCourses = academics.filter(course => {
    if (partnerFilter === 'all') return true;
    return course.owner === partnerFilter;
  });

  const handleQueueAssignmentAsTask = (course, assn) => {
    onCreateTask({
      id: `task-${Date.now()}`,
      title: `${course.code}: ${assn.title}`,
      stage: 'planned',
      estMinutes: assn.estMinutes || 60,
      category: 'Academic',
      priority: 'high',
      owner: course.owner || 'Huitzil',
      notes: `Due ${formatDueDateLabel(assn.dueDate)} (${course.owner})`,
      dueDate: assn.dueDate,
      completed: false,
      completedAt: null,
      linkedBlockId: null
    });
    setViewMode('board');
    setMobileStage('planned');
  };

  const handlePromoteProjectToTask = (proj) => {
    onCreateTask({
      id: `task-${Date.now()}`,
      title: `${proj.name}: ${proj.nextAction}`,
      stage: 'brainstorm',
      estMinutes: 60,
      category: 'Project',
      priority: 'medium',
      notes: `Promoted from Incubator (${proj.status})`,
      dueDate: null,
      completed: false,
      completedAt: null,
      linkedBlockId: null
    });
    setViewMode('board');
    setMobileStage('brainstorm');
  };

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
    <div style={{ display: 'flex', flexDirection: 'column', gap: isMobile ? '14px' : '20px', maxWidth: '1440px', margin: '0 auto' }}>
      
      {/* 1. Header HUD & Pipeline Metrics */}
      <div className="glass-panel view-header-panel" style={{ padding: '20px 24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '4px' }}>
              <div style={{
                background: 'rgba(46, 230, 168, 0.12)',
                border: '1px solid var(--border-light)',
                borderRadius: '8px',
                padding: '7px',
                color: 'var(--color-leaf-primary)'
              }}>
                <ListTodo size={isMobile ? 18 : 22} strokeWidth={2.5} />
              </div>
              <div>
                <h1 style={{ fontSize: isMobile ? '17px' : '20px', fontWeight: '800', color: 'var(--text-main)', letterSpacing: '-0.02em', margin: 0 }}>
                  Tasks & Horizons
                </h1>
                {!isMobile && (
                  <p style={{ fontSize: '11px', color: 'var(--text-muted)', margin: 0 }}>
                    Task Pipeline (Brainstorm ➔ Planned ➔ Runway ➔ Complete), Academic Syllabi, Certs & Incubator
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Action & View Toggles */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', width: isMobile ? '100%' : 'auto', justifyContent: 'space-between' }}>
            <div style={{
              display: 'flex',
              background: 'var(--bg-surface)',
              border: '1px solid var(--border-strong)',
              borderRadius: 'var(--radius-sm)',
              padding: '2px',
              flex: isMobile ? 1 : 'initial'
            }}>
              <button
                onClick={() => setViewMode('board')}
                style={{
                  flex: isMobile ? 1 : 'initial',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '5px',
                  background: viewMode === 'board' ? 'var(--bg-surface-elevated)' : 'transparent',
                  border: 'none',
                  color: viewMode === 'board' ? 'var(--color-leaf-primary)' : 'var(--text-muted)',
                  borderRadius: '4px',
                  padding: '7px 10px',
                  fontSize: '11px',
                  fontWeight: '700',
                  cursor: 'pointer'
                }}
              >
                <Columns3 size={13} />
                <span>Board</span>
              </button>
              <button
                onClick={() => setViewMode('list')}
                style={{
                  flex: isMobile ? 1 : 'initial',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '5px',
                  background: viewMode === 'list' ? 'var(--bg-surface-elevated)' : 'transparent',
                  border: 'none',
                  color: viewMode === 'list' ? 'var(--color-leaf-primary)' : 'var(--text-muted)',
                  borderRadius: '4px',
                  padding: '7px 10px',
                  fontSize: '11px',
                  fontWeight: '700',
                  cursor: 'pointer'
                }}
              >
                <List size={13} />
                <span>List</span>
              </button>
              <button
                onClick={() => setViewMode('horizons')}
                style={{
                  flex: isMobile ? 1 : 'initial',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '5px',
                  background: viewMode === 'horizons' ? 'var(--bg-surface-elevated)' : 'transparent',
                  border: 'none',
                  color: viewMode === 'horizons' ? 'var(--color-leaf-primary)' : 'var(--text-muted)',
                  borderRadius: '4px',
                  padding: '7px 10px',
                  fontSize: '11px',
                  fontWeight: '700',
                  cursor: 'pointer'
                }}
              >
                <Compass size={13} />
                <span>Horizons</span>
              </button>
            </div>

            <button
              onClick={() => openCreateModal(isMobile && viewMode === 'board' ? mobileStage : 'brainstorm')}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                background: 'var(--color-leaf-primary)',
                border: 'none',
                color: '#000000',
                borderRadius: 'var(--radius-sm)',
                padding: '8px 12px',
                fontSize: '11px',
                fontWeight: '800',
                cursor: 'pointer',
                fontFamily: 'var(--font-mono)'
              }}
            >
              <Plus size={14} strokeWidth={3} />
              <span>{isMobile ? 'TASK' : 'NEW TASK'}</span>
            </button>
          </div>
        </div>

        {/* Pipeline Metrics Counters (Shown in Pipeline Modes) */}
        {viewMode !== 'horizons' && (
        <div
          className="grid-metrics"
          style={{
            borderTop: '1px solid var(--border-light)',
            paddingTop: '12px'
          }}
        >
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
        )}
      </div>

      {/* 2. Filter & Search Controls (Pipeline Modes) */}
      {viewMode !== 'horizons' && (
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
        {/* Category Pills */}
        <div className="scroll-tabs" style={{ width: isMobile ? '100%' : 'auto' }}>
          {['all', 'Academic', 'Certification', 'Project', 'Work', 'Life'].map(cat => (
            <button
              key={cat}
              onClick={() => setFilterCategory(cat)}
              style={{
                background: filterCategory === cat ? 'var(--color-leaf-light)' : 'var(--bg-surface)',
                border: `1px solid ${filterCategory === cat ? 'var(--color-leaf-primary)' : 'var(--border-light)'}`,
                borderRadius: 'var(--radius-full)',
                padding: '6px 12px',
                fontSize: '11px',
                fontWeight: filterCategory === cat ? '800' : '500',
                color: filterCategory === cat ? 'var(--color-leaf-primary)' : 'var(--text-muted)',
                cursor: 'pointer'
              }}
            >
              {cat === 'all' ? 'All' : cat}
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
          padding: '8px 10px',
          width: isMobile ? '100%' : 'auto',
          minWidth: isMobile ? 0 : '220px'
        }}>
          <Search size={14} color="var(--text-muted)" />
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
              fontSize: '12px',
              width: '100%'
            }}
          />
        </div>
      </div>
      )}

      {/* 3. Board View (Stage-Tab Single Column on Mobile, 4-Column Kanban on Desktop) */}
      {viewMode === 'board' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {isMobile && (
            <div className="scroll-tabs" style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-light)', padding: '4px', borderRadius: 'var(--radius-sm)' }}>
              {stages.map(st => {
                const count = filteredTasks.filter(t => t.stage === st.id).length;
                const active = mobileStage === st.id;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setMobileStage(st.id)}
                    style={{
                      background: active ? 'var(--bg-surface-elevated)' : 'transparent',
                      border: active ? `1px solid ${st.borderColor}` : '1px solid transparent',
                      color: active ? st.color : 'var(--text-muted)',
                      padding: '7px 10px',
                      borderRadius: '6px',
                      fontSize: '11px',
                      fontWeight: '800',
                      fontFamily: 'var(--font-mono)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '5px'
                    }}
                  >
                    <span>{st.label.split(' ')[0]}</span>
                    <span style={{ opacity: 0.85 }}>({count})</span>
                  </button>
                );
              })}
            </div>
          )}

        <div style={{
          display: 'grid',
          gridTemplateColumns: isMobile ? '1fr' : 'repeat(4, minmax(280px, 1fr))',
          gap: '16px',
          overflowX: isMobile ? 'visible' : 'auto',
          paddingBottom: isMobile ? '0' : '16px',
          alignItems: 'start'
        }}>
          {stages.filter(stage => !isMobile || stage.id === mobileStage).map(stage => {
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
                  minHeight: isMobile ? 'auto' : '520px'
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

                        {(task.dueDate || task.owner === 'Partner') && (
                          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', fontSize: '9px', fontFamily: 'var(--font-mono)' }}>
                            {task.dueDate && (
                              <span style={{ color: 'var(--color-sun-warm)', background: 'var(--color-sun-light)', padding: '1px 5px', borderRadius: '3px', fontWeight: '700' }}>
                                Due: {formatDueDateLabel(task.dueDate)}
                              </span>
                            )}
                            {task.owner === 'Partner' && (
                              <span style={{ color: 'var(--color-transit-terracotta)', background: 'var(--color-transit-bg)', padding: '1px 5px', borderRadius: '3px', fontWeight: '700' }}>
                                Shared: Partner
                              </span>
                            )}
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
        </div>
      )}

      {/* 4. List View (Stacked Mobile Cards on Phone, Table on Desktop) */}
      {viewMode === 'list' && isMobile && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {filteredTasks.length === 0 ? (
            <div className="glass-panel" style={{ padding: '28px', textAlign: 'center', color: 'var(--text-dim)', fontStyle: 'italic', fontSize: '12px' }}>
              No matching tasks found.
            </div>
          ) : (
            filteredTasks.map(task => {
              const stageObj = stages.find(s => s.id === task.stage) || stages[0];
              return (
                <div
                  key={task.id}
                  className="glass-card"
                  style={{
                    padding: '12px 14px',
                    borderLeft: `4px solid ${stageObj.color}`,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                    <button
                      onClick={() => onAdvanceStage(task.id, task.completed ? 'planned' : 'complete')}
                      style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: '2px 0 0 0', color: task.completed ? '#10b981' : 'var(--text-dim)', flexShrink: 0 }}
                    >
                      {task.completed ? <CheckCircle2 size={18} /> : <Circle size={18} />}
                    </button>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{
                        fontWeight: '700',
                        fontSize: '13px',
                        color: task.completed ? 'var(--text-muted)' : 'var(--text-main)',
                        textDecoration: task.completed ? 'line-through' : 'none',
                        lineHeight: 1.35
                      }}>
                        {task.title}
                      </div>
                      {task.notes && (
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '3px' }}>
                          {task.notes}
                        </div>
                      )}
                    </div>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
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
                          padding: '4px 6px',
                          fontFamily: 'var(--font-mono)'
                        }}
                      >
                        <option value="brainstorm">1. Brainstorm</option>
                        <option value="planned">2. Planned</option>
                        <option value="in_progress">3. In Progress</option>
                        <option value="complete">4. Complete</option>
                      </select>
                      {getPriorityBadge(task.priority)}
                      <span style={{ fontSize: '10px', fontFamily: 'var(--font-mono)', fontWeight: '700', color: 'var(--text-main)' }}>
                        {task.estMinutes}m
                      </span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      {task.stage === 'planned' && (
                        <button
                          onClick={() => onWeaveToRunway(task)}
                          style={{
                            background: 'var(--color-sun-light)',
                            border: '1px solid var(--color-sun-amber)',
                            color: 'var(--color-sun-warm)',
                            borderRadius: '4px',
                            padding: '5px 10px',
                            fontSize: '10px',
                            fontWeight: '700',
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
                        style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-light)', color: 'var(--text-muted)', padding: '6px', borderRadius: '4px', display: 'flex' }}
                        title="Edit"
                      >
                        <Edit3 size={13} />
                      </button>
                      <button
                        onClick={() => onDeleteTask(task.id)}
                        style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-light)', color: 'var(--text-dim)', padding: '6px', borderRadius: '4px', display: 'flex' }}
                        title="Delete"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {viewMode === 'list' && !isMobile && (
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

      {/* 4B. Horizons View (Syllabi, Certs & Incubator) */}
      {viewMode === 'horizons' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: isMobile ? '14px' : '20px' }}>
          {/* Partner Filter Pills */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
            <div className="scroll-tabs" style={{ background: 'var(--color-leaf-light)', padding: '3px', borderRadius: 'var(--radius-sm)' }}>
              {['all', 'Huitzil', 'Partner'].map(filter => (
                <button
                  key={filter}
                  type="button"
                  onClick={() => setPartnerFilter(filter)}
                  style={{
                    background: partnerFilter === filter ? 'var(--color-leaf-primary)' : 'transparent',
                    color: partnerFilter === filter ? '#000' : 'var(--text-main)',
                    padding: '6px 12px',
                    borderRadius: '6px',
                    fontSize: '11px',
                    fontWeight: '800'
                  }}
                >
                  {filter === 'all' ? 'All Commitments' : filter}
                </button>
              ))}
            </div>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
              {filteredCourses.length} Courses • {certifications.length} Certs • {chillingProjects.length} Incubator
            </span>
          </div>

          {/* Academic Syllabi Section */}
          <div className="glass-panel section-panel" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
              <h3 style={{ fontSize: '14px', fontWeight: '800', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <GraduationCap size={18} color="var(--color-leaf-primary)" />
                ACADEMIC SYLLABI & WEEKLY ASSIGNMENTS
              </h3>
            </div>

            <div className="grid-auto-cards">
              {filteredCourses.map(course => (
                <div key={course.id} className="glass-card" style={{ padding: '16px', borderLeft: `5px solid ${course.color}` }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
                    <div>
                      <h4 style={{ fontSize: '14px', fontWeight: '800', color: 'var(--text-main)' }}>
                        {course.code}: {course.name}
                      </h4>
                      <p style={{ fontSize: '10px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                        Primary: {course.owner}
                      </p>
                    </div>
                    <span style={{ fontSize: '10px', padding: '3px 8px', borderRadius: '4px', background: 'var(--color-leaf-light)', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontWeight: '700' }}>
                      Active Semester
                    </span>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {course.assignments.map(assn => (
                      <div key={assn.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', padding: '10px', background: 'var(--bg-surface-elevated)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-light)' }}>
                        <div>
                          <div style={{ fontWeight: '700', fontSize: '12px', color: 'var(--text-main)' }}>
                            {assn.title}
                          </div>
                          <div style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '2px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                            <span>Due: {formatDueDateLabel(assn.dueDate)}</span>
                            <span>•</span>
                            <span>Est: {assn.estMinutes}m ({assn.loggedMinutes}m logged)</span>
                          </div>
                        </div>

                        <div style={{ display: 'flex', gap: '6px' }}>
                          <button
                            type="button"
                            onClick={() => handleQueueAssignmentAsTask(course, assn)}
                            style={{
                              background: 'var(--bg-surface)',
                              border: '1px solid var(--border-strong)',
                              color: 'var(--text-main)',
                              padding: '5px 9px',
                              borderRadius: '4px',
                              fontSize: '10px',
                              fontWeight: '700'
                            }}
                          >
                            + Task
                          </button>
                          {onScheduleAssignment && (
                            <button
                              type="button"
                              onClick={() => onScheduleAssignment(assn)}
                              style={{
                                background: 'var(--color-leaf-light)',
                                border: '1px solid var(--color-leaf-border)',
                                color: 'var(--color-leaf-primary)',
                                padding: '5px 10px',
                                borderRadius: '4px',
                                fontSize: '10px',
                                fontWeight: '800'
                              }}
                            >
                              Schedule
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Certifications Long-Term Pace */}
          <div className="glass-panel section-panel" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <h3 style={{ fontSize: '14px', fontWeight: '800', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Award size={18} color="var(--color-sun-amber)" />
              CERTIFICATION HORIZONS & VELOCITY
            </h3>

            <div className="grid-auto-cards">
              {certifications.map(cert => {
                const pct = Math.round((cert.loggedHours / cert.totalRequiredHours) * 100);
                return (
                  <div key={cert.id} className="glass-card" style={{ padding: '16px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px', marginBottom: '8px' }}>
                      <span style={{ fontSize: '14px', fontWeight: '800', color: 'var(--text-main)' }}>
                        {cert.title}
                      </span>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '13px', fontWeight: '800', color: 'var(--color-sun-warm)' }}>
                        {pct}% Complete
                      </span>
                    </div>

                    <div className="solar-battery-bar" style={{ height: '8px', marginBottom: '10px' }}>
                      <div className="solar-battery-fill" style={{ width: `${pct}%`, background: cert.color }} />
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px', fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                      <span>Logged: {cert.loggedHours}h / {cert.totalRequiredHours}h</span>
                      <span>Target Exam: {cert.targetExamDate}</span>
                    </div>
                    <div style={{ marginTop: '8px', fontSize: '11px', color: 'var(--color-sun-warm)', fontWeight: '700' }}>
                      Required Weekly Pace: {cert.targetWeeklyHours} hours/week to hit target date
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Chilling Projects Incubator */}
          <div className="glass-panel section-panel" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <h3 style={{ fontSize: '14px', fontWeight: '800', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Briefcase size={18} color="var(--color-transit-terracotta)" />
              CHILLING PROJECTS (INCUBATOR ZONE)
            </h3>

            <div className="grid-auto-cards">
              {chillingProjects.map(proj => (
                <div key={proj.id} className="glass-card" style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: '10px', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px', gap: '8px' }}>
                      <span style={{ fontWeight: '800', fontSize: '13px' }}>{proj.name}</span>
                      <span style={{ fontSize: '10px', padding: '2px 6px', borderRadius: '4px', background: 'var(--color-leaf-light)', color: 'var(--color-leaf-primary)', fontFamily: 'var(--font-mono)', fontWeight: '700' }}>
                        {proj.status}
                      </span>
                    </div>
                    <p style={{ color: 'var(--text-muted)', fontSize: '11px', lineHeight: '1.4' }}>
                      <strong style={{ color: 'var(--text-main)' }}>Next Physical Action:</strong> {proj.nextAction}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handlePromoteProjectToTask(proj)}
                    style={{
                      alignSelf: 'flex-start',
                      background: 'var(--bg-surface-elevated)',
                      border: '1px solid var(--border-strong)',
                      color: 'var(--text-main)',
                      padding: '5px 10px',
                      borderRadius: '4px',
                      fontSize: '10px',
                      fontWeight: '700'
                    }}
                  >
                    + Send to Pipeline
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 5. Create / Edit Task Modal */}
      {isCreateModalOpen && (
        <div className="modal-backdrop" onClick={() => setIsCreateModalOpen(false)}>
          <div
            className="glass-panel modal-sheet"
            style={{
              maxWidth: '460px',
              padding: '24px',
              borderRadius: 'var(--radius-md)'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sheet-grab-handle" />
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
              <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '12px' }}>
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

              {/* Due Date (ISO YYYY-MM-DD for Calendar Sync) */}
              <div>
                <label style={{ display: 'block', fontSize: '10px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', textTransform: 'uppercase', marginBottom: '4px' }}>
                  Target Due Date (Syncs with Week & Month)
                </label>
                <input
                  type="date"
                  value={formDueDate}
                  onChange={(e) => setFormDueDate(e.target.value)}
                  style={{
                    width: '100%',
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border-strong)',
                    borderRadius: 'var(--radius-sm)',
                    padding: '8px 10px',
                    color: 'var(--text-main)',
                    fontSize: '12px',
                    fontFamily: 'var(--font-mono)'
                  }}
                />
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
