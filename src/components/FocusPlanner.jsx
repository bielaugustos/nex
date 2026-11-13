import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownRight, Cards, CaretDown, Check, DotsSixVertical, DotsThreeVertical, Info, PencilSimple, Play, Plus, Repeat, Target, Trash, X,
} from '@phosphor-icons/react';
import FilterBar from './FilterBar.jsx';
import PlannerMonthPicker from './PlannerMonthPicker.jsx';
import TaskEditorDrawer from './TaskEditorDrawer.jsx';
import TaskDetailsDrawer from './TaskDetailsDrawer.jsx';
import {
  addSubtask, applyFilters, createPlanItem, dayLoad, exportPlanCsv, filterAndSortPlan, isOverdue, localDate, monthGrid,
  moveToDate, normalizeCapacity, parseQuickTask, planTimeMetrics, postponeDate, removeSubtask, shiftDate, subtaskProgress,
  summarizePlan, summarizeTimeGoals, toggleCompleted as toggleDone, toggleSubtask, weekDates, weekStrip,
} from '../models/plan.js';
import { useTaskFilters } from '../hooks/useTaskFilters.js';
import { useStored } from '../hooks/useStored.js';
import '../styles/focusPlanner.css';

const priorities = [['alta', 'Alta'], ['media', 'Média'], ['baixa', 'Baixa']];
const SWIPE_DISTANCE = 80;
const EMPTY_EXTRAS = {
  tagsText: '', repeat: '', startTime: '', deckId: '', undated: false, subtasks: [],
};
const UNDO_MS = 5000;
const WEEKDAY_LABELS = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'];
const dayLabel = (date) => (date
  ? new Date(`${date}T12:00:00`).toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' })
  : 'sem data');
const relativeDay = (date, today) => {
  if (!date) return 'sem data';
  if (date === today) return 'hoje';
  if (date === shiftDate(today, -1)) return 'ontem';
  if (date === shiftDate(today, 1)) return 'amanhã';
  return new Date(`${date}T12:00:00`).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
};
const editorPayload = (values) => ({
  title: values.title,
  notes: values.notes,
  date: values.undated ? '' : values.date,
  targetMinutes: values.targetMinutes,
  priority: values.priority,
  tags: String(values.tagsText || '').split(/[\s,]+/).filter(Boolean),
  repeat: values.repeat || null,
  deckId: values.deckId || null,
  startTime: values.startTime || null,
  subtasks: values.subtasks || [],
});

export default function FocusPlanner({
  items, setItems, sessions, selectedIds, setSelectedIds, disabled, onStart, navigate, askCompleteId, onResolveAsk,
}) {
  const [taskDate, setTaskDate] = useState(localDate());
  const [title, setTitle] = useState('');
  const [quickTitle, setQuickTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [targetMinutes, setTargetMinutes] = useState(25);
  const [priority, setPriority] = useState('media');
  const [editingId, setEditingId] = useState(null);
  const [draft, setDraft] = useState(null);
  const [error, setError] = useState('');
  const [expanded] = useState(true);
  const [priorityMenu, setPriorityMenu] = useState(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [detailsId, setDetailsId] = useState(null);
  const [expandedItemId, setExpandedItemId] = useState(null);
  const [inlineEditingId, setInlineEditingId] = useState(null);
  const [inlineTitle, setInlineTitle] = useState('');
  const {
    filters, query, setFilter, reset, activeCount,
  } = useTaskFilters();
  const [subtaskTitle, setSubtaskTitle] = useState('');
  const [undo, setUndo] = useState(null);
  const [storedCapacity, setStoredCapacity] = useStored('plan-capacity', 120);
  const [decks] = useStored('flashcard-decks', []);
  const [extras, setExtras] = useState(EMPTY_EXTRAS);
  const [menuOpen, setMenuOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [collapsed, setCollapsed] = useState({ upcoming: true, undated: true });
  const [swipeState, setSwipeState] = useState(null);
  const [postponeId, setPostponeId] = useState(null);
  const swipe = React.useRef(null);
  const capacity = normalizeCapacity(storedCapacity);
  const safeDecks = Array.isArray(decks) ? decks : [];
  const today = localDate();
  const period = filters.period;
  const searching = Boolean(filters.q);
  const listFilters = period === 'mes' ? { ...filters, period: 'dia' } : filters;
  const visible = applyFilters(items, { ...listFilters, linkedIds: selectedIds });
  const quickPreview = useMemo(() => parseQuickTask(quickTitle, filters.date), [quickTitle, filters.date]);
  const overdue = items.filter((item) => isOverdue(item, today));
  const sectioned = period === 'dia' && !searching && filters.status === 'pendentes';
  const allPending = sectioned ? applyFilters(items, { ...filters, period: 'todos', linkedIds: selectedIds }) : [];
  const sections = sectioned ? [
    {
      key: 'overdue', label: 'atrasadas', date: null, items: allPending.filter((item) => isOverdue(item, today) && item.date !== filters.date),
    },
    {
      key: 'day', label: filters.date === today ? 'hoje' : dayLabel(filters.date), date: filters.date, items: visible,
    },
    {
      key: 'upcoming', label: 'próximas', date: null, items: allPending.filter((item) => item.date > filters.date).sort((a, b) => a.date.localeCompare(b.date)),
    },
    {
      key: 'undated', label: 'sem data', date: '', items: allPending.filter((item) => !item.date),
    },
  ] : [];
  const shownCount = sectioned ? sections.reduce((total, section) => total + section.items.length, 0) : visible.length;
  const pendingPeriodItems = visible.filter((item) => !item.completed);
  const summary = summarizePlan(visible, sessions);
  const timeGoals = summarizeTimeGoals(visible, sessions);
  const pendingTimeGoals = summarizeTimeGoals(pendingPeriodItems, sessions);
  const quickItems = filterAndSortPlan(pendingPeriodItems, {
    status: 'all', priority: 'all', sortBy: 'priority',
  });
  const priorityLabel = (value) => priorities.find(([key]) => key === value)?.[1] || 'Média';

  const add = (event) => {
    event.preventDefault();
    try {
      const item = createPlanItem(editorPayload(editorValues));
      setItems((previous) => [...previous, item]);
      setTitle('');
      setNotes('');
      setExtras(EMPTY_EXTRAS);
      setError('');
      setEditorOpen(false);
    } catch (caughtError) {
      setError(caughtError.message);
    }
  };

  const addQuickTask = (event) => {
    event.preventDefault();
    try {
      const parsed = parseQuickTask(quickTitle, filters.date);
      const item = createPlanItem({
        title: parsed.title,
        date: parsed.date,
        targetMinutes: parsed.targetMinutes,
        priority: parsed.priority,
        tags: parsed.tags,
      });
      setItems((previous) => [...previous, item]);
      setQuickTitle('');
      setError('');
    } catch (caughtError) {
      setError(caughtError.message);
    }
  };

  const edit = (item) => {
    setEditingId(item.id);
    setDraft({
      title: item.title,
      notes: item.notes || '',
      date: item.date || filters.date,
      targetMinutes: item.targetMinutes,
      priority: item.priority,
      tagsText: (item.tags || []).map((tag) => `#${tag}`).join(' '),
      repeat: item.repeat || '',
      deckId: item.deckId || '',
      startTime: item.startTime || '',
      undated: !item.date,
      subtasks: item.subtasks || [],
    });
    setError('');
    setDetailsId(null);
    setEditorOpen(true);
  };

  const saveEdit = (event) => {
    event.preventDefault();
    try {
      const current = items.find((item) => item.id === editingId);
      if (!current) throw new Error('Atividade não encontrada');
      const next = createPlanItem({ ...current, ...editorPayload(draft) });
      setItems((previous) => previous.map((item) => (
        item.id === editingId ? next : item
      )));
      setEditingId(null);
      setDraft(null);
      setError('');
      setEditorOpen(false);
    } catch (caughtError) {
      setError(caughtError.message);
    }
  };

  const cancelEdit = () => {
    setEditingId(null);
    setDraft(null);
    setError('');
    setEditorOpen(false);
  };

  const openCreate = () => {
    setTaskDate(filters.date);
    setTitle('');
    setNotes('');
    setTargetMinutes(25);
    setPriority('media');
    setExtras(EMPTY_EXTRAS);
    setError('');
    setEditorOpen(true);
  };

  const closeEditor = () => {
    setEditingId(null);
    setDraft(null);
    setEditorOpen(false);
    setError('');
  };

  const detailsItem = items.find((item) => item.id === detailsId) || null;
  const formatDate = (value) => (value ? new Date(`${value}T12:00:00`).toLocaleDateString('pt-BR') : 'sem data');
  const formatCreatedAt = (value) => new Date(value || Date.now()).toLocaleDateString('pt-BR');
  const formatDuration = (seconds) => `${Math.floor(seconds / 60)} min`;
  const editorValues = editingId && draft
    ? draft
    : {
      title, notes, date: taskDate, targetMinutes, priority, ...extras,
    };
  const updateEditorField = (field, value) => {
    if (editingId) {
      setDraft((current) => ({ ...current, [field]: value }));
      return;
    }
    if (field in EMPTY_EXTRAS) {
      setExtras((current) => ({ ...current, [field]: value }));
      return;
    }
    if (field === 'title') setTitle(value);
    if (field === 'notes') setNotes(value);
    if (field === 'date') setTaskDate(value);
    if (field === 'targetMinutes') setTargetMinutes(value);
    if (field === 'priority') setPriority(value);
  };

  const toggleSelection = (id) => {
    setSelectedIds((current) => (
      current.includes(id)
        ? current.filter((selectedId) => selectedId !== id)
        : [...current, id]
    ));
  };

  const startInlineTitleEdit = (item) => {
    setExpandedItemId(item.id);
    setInlineEditingId(item.id);
    setInlineTitle(item.title);
    setError('');
  };

  const cancelInlineTitleEdit = () => {
    setInlineEditingId(null);
    setInlineTitle('');
    setExpandedItemId(null);
    setError('');
  };

  useEffect(() => {
    if (!expandedItemId) return undefined;
    const handleOutsidePointerDown = (event) => {
      if (event.target?.closest?.('.nexo-planner-item')) return;
      setExpandedItemId(null);
      setInlineEditingId(null);
      setInlineTitle('');
    };
    document.addEventListener('pointerdown', handleOutsidePointerDown);
    return () => document.removeEventListener('pointerdown', handleOutsidePointerDown);
  }, [expandedItemId]);

  const toggleItemExpanded = (event, item) => {
    if (event.target?.closest?.('button, input, textarea, select, a, label, form')) return;
    setInlineEditingId(null);
    setInlineTitle('');
    setExpandedItemId((current) => (current === item.id ? null : item.id));
  };

  const saveInlineTitle = (event, item) => {
    event.preventDefault();
    try {
      const next = createPlanItem({ ...item, title: inlineTitle });
      setItems((previous) => previous.map((current) => (
        current.id === item.id ? next : current
      )));
      cancelInlineTitleEdit();
    } catch (caughtError) {
      setError(caughtError.message);
    }
  };

  useEffect(() => {
    if (!inlineEditingId) return undefined;

    const handleOutsidePointerDown = (event) => {
      if (
        event.target?.closest?.('.nexo-planner-inline-title-form')
        || event.target?.closest?.('.nexo-planner-actions')
      ) return;
      const item = items.find((current) => current.id === inlineEditingId);
      if (!item) return;

      try {
        const next = createPlanItem({ ...item, title: inlineTitle });
        setItems((previous) => previous.map((current) => (
          current.id === item.id ? next : current
        )));
        cancelInlineTitleEdit();
      } catch (caughtError) {
        setError(caughtError.message);
      }
    };

    document.addEventListener('pointerdown', handleOutsidePointerDown);
    return () => document.removeEventListener('pointerdown', handleOutsidePointerDown);
  }, [inlineEditingId, inlineTitle, items]);

  const toggleCompleted = (item) => {
    setItems((previous) => toggleDone(previous, item.id));
  };

  const undoTimer = React.useRef(null);
  useEffect(() => () => window.clearTimeout(undoTimer.current), []);

  const removeMany = (targets, label) => {
    const ids = targets.filter((item) => !(disabled && selectedIds.includes(item.id))).map((item) => item.id);
    if (!ids.length) return;
    const entries = items
      .map((item, index) => ({ item, index }))
      .filter(({ item }) => ids.includes(item.id));
    const selected = ids.filter((id) => selectedIds.includes(id));
    if (selected.length) setSelectedIds((current) => current.filter((selectedId) => !ids.includes(selectedId)));
    setItems((previous) => previous.filter((current) => !ids.includes(current.id)));
    setExpandedItemId(null);
    setPostponeId(null);
    setUndo({ label, entries, selected });
    window.clearTimeout(undoTimer.current);
    undoTimer.current = window.setTimeout(() => setUndo(null), UNDO_MS);
  };

  const remove = (item) => removeMany([item], `"${item.title}" excluída`);

  const undoRemove = () => {
    if (!undo) return;
    window.clearTimeout(undoTimer.current);
    setItems((previous) => {
      const next = [...previous];
      undo.entries.forEach(({ item, index }) => next.splice(Math.min(index, next.length), 0, item));
      return next;
    });
    if (undo.selected.length) setSelectedIds((current) => [...current, ...undo.selected]);
    setUndo(null);
  };

  const moveItem = (id, date) => {
    const item = items.find((current) => current.id === id);
    if (!item || (item.date || '') === date) return;
    try {
      const moved = moveToDate(item, date);
      setItems((previous) => previous.map((current) => (current.id === id ? moved : current)));
      setError('');
    } catch (caughtError) {
      setError(caughtError.message);
    }
  };

  const dropProps = (date) => ({
    onDragOver: (event) => event.preventDefault(),
    onDrop: (event) => {
      event.preventDefault();
      moveItem(event.dataTransfer?.getData('text/plain'), date);
    },
  });

  const postpone = (item, kind) => {
    moveItem(item.id, postponeDate(kind, today));
    setPostponeId(null);
  };

  const finishSwipe = (item) => {
    const state = swipe.current;
    swipe.current = null;
    const dx = swipeState?.id === item.id ? swipeState.dx : 0;
    setSwipeState(null);
    if (!state?.active) return;
    if (dx >= SWIPE_DISTANCE) toggleCompleted(item);
    else if (dx <= -SWIPE_DISTANCE) setPostponeId(item.id);
  };

  const swipeHandlers = (item, locked) => ({
    onPointerDown: (event) => {
      if (locked || event.button > 0 || event.target.closest?.('button, input, textarea, select, a, label, form')) return;
      swipe.current = {
        id: item.id, x: event.clientX, y: event.clientY, active: false,
      };
    },
    onPointerMove: (event) => {
      const state = swipe.current;
      if (!state || state.id !== item.id) return;
      const dx = event.clientX - state.x;
      const dy = event.clientY - state.y;
      if (!state.active) {
        if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
          swipe.current = null;
          return;
        }
        if (Math.abs(dx) > 10) state.active = true;
      }
      if (state.active) setSwipeState({ id: item.id, dx: Math.max(-120, Math.min(120, dx)) });
    },
    onPointerUp: () => finishSwipe(item),
    onPointerCancel: () => {
      swipe.current = null;
      setSwipeState(null);
    },
  });

  const exportCsv = () => {
    const blob = new Blob([`\ufeff${exportPlanCsv(items)}`], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'nexo-tarefas.csv';
    link.click();
    URL.revokeObjectURL(url);
    setMenuOpen(false);
  };

  const clearCompleted = () => {
    removeMany(items.filter((item) => item.completed), 'concluídas removidas');
    setMenuOpen(false);
  };

  const toggleSection = (key) => setCollapsed((current) => ({ ...current, [key]: !current[key] }));

  const patchItem = (id, change) => setItems((previous) => previous.map((current) => (
    current.id === id ? change(current) : current
  )));

  const submitSubtask = (event, item) => {
    event.preventDefault();
    if (!subtaskTitle.trim()) return;
    patchItem(item.id, (current) => addSubtask(current, subtaskTitle));
    setSubtaskTitle('');
  };

  const moveOverdueToToday = () => setItems((previous) => previous.map((item) => (
    isOverdue(item, today) ? { ...item, date: today } : item
  )));

  const createOn = (date) => {
    openCreate();
    setTaskDate(date);
  };

  const dayHeader = (date) => {
    const load = dayLoad(items, date, capacity);
    return (
      <header className={`nexo-planner-day-head${date === today ? ' is-today' : ''}${load.full ? ' is-full' : ''}`}>
        <strong>{dayLabel(date)}{date === today ? ' · hoje' : ''}</strong>
        <span>{load.count ? `${load.count} · ${load.minutes}m` : 'vazio'}</span>
        {load.count > 0 && (
          <span
            className="nexo-planner-load"
            role="img"
            aria-label={`Carga: ${load.minutes} de ${capacity} minutos${load.full ? ', dia cheio' : ''}`}
          >
            <i style={{ width: `${Math.min(100, (load.minutes / capacity) * 100)}%` }} />
          </span>
        )}
        <button type="button" className="nexo-planner-day-add" aria-label={`Nova tarefa em ${dayLabel(date)}`} onClick={() => createOn(date)}>
          <Plus size={14} aria-hidden="true" />
        </button>
      </header>
    );
  };

  const renderRows = (renderItem) => {
    if (sectioned) {
      return sections.map((section) => {
        if (!section.items.length && section.key !== 'day') return null;
        const open = !collapsed[section.key];
        return (
          <div
            key={section.key}
            className={`nexo-planner-section is-${section.key}`}
            role="group"
            aria-label={section.label}
            {...(section.date !== null ? dropProps(section.date) : {})}
          >
            <button
              type="button"
              className="nexo-planner-section-head"
              aria-expanded={open}
              onClick={() => toggleSection(section.key)}
            >
              <CaretDown size={12} weight="bold" aria-hidden="true" className={open ? '' : 'is-closed'} />
              {`${section.label} (${section.items.length})`}
            </button>
            {open && (section.items.length
              ? section.items.map(renderItem)
              : <p className="nexo-planner-section-empty">nada planejado para este dia.</p>)}
          </div>
        );
      });
    }
    if (period !== 'semana' && !searching) return visible.map(renderItem);
    const dates = period === 'semana' && !searching
      ? weekDates(filters.date)
      : [...new Set(visible.map((item) => item.date))].sort();
    return dates.map((date) => (
      <div key={date} className="nexo-planner-day" {...dropProps(date)}>
        {dayHeader(date)}
        {visible.filter((item) => item.date === date).map(renderItem)}
      </div>
    ));
  };

  return (
    <section
      className={`nexo-planner${expanded ? '' : ' is-collapsed'}`}
      aria-label="Planejamento diário e semanal"
    >
      <div className="nexo-planner-heading">
        <div className="nexo-planner-heading-title">
          <h2>lista de tarefas</h2>
          <span>
            • {Math.floor(pendingTimeGoals.plannedSeconds / 60)}min |{' '}
            {pendingPeriodItems.filter((item) => item.priority === 'alta').length} alta
            {' '}({pendingPeriodItems.length} tarefas totais)
          </span>
        </div>
        <button
          type="button"
          className="nexo-planner-menu-button"
          aria-label="Menu da lista de tarefas"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <DotsThreeVertical size={20} weight="bold" aria-hidden="true" />
        </button>
      </div>
      {menuOpen && (
        <div className="nexo-planner-menu" role="menu" aria-label="Opções da lista">
          <label>
            capacidade diária (min)
            <input
              key={capacity}
              type="number"
              min="30"
              max="720"
              step="15"
              defaultValue={capacity}
              aria-label="Capacidade diária em minutos"
              onBlur={(event) => setStoredCapacity(normalizeCapacity(event.target.value))}
              onKeyDown={(event) => {
                if (event.key === 'Enter') event.currentTarget.blur();
              }}
            />
          </label>
          <button type="button" role="menuitem" disabled={!items.some((item) => item.completed)} onClick={clearCompleted}>
            limpar concluídas
          </button>
          <button type="button" role="menuitem" disabled={!items.length} onClick={exportCsv}>
            exportar (CSV)
          </button>
        </div>
      )}

      <div className="nexo-planner-summary" aria-label="Resumo do planejamento">
        <span><strong>{summary.pending}</strong> pendentes</span>
        <span><strong>{summary.completed}</strong> concluídas</span>
        <span><strong>{Math.floor(timeGoals.recordedSeconds / 60)}</strong> min realizados</span>
      </div>

      {!expanded && (
        <div className="nexo-planner-quick" aria-label="Checklist rápido de atividades">
          <div className="nexo-planner-quick-heading">
            <strong>Checklist rápido</strong>
            <span>{quickItems.length} pendente(s)</span>
          </div>
          {quickItems.length === 0 ? (
            <p className="nexo-planner-quick-empty">Nenhuma atividade pendente neste período.</p>
          ) : (
            <ul className="nexo-planner-quick-list">
              {quickItems.slice(0, 4).map((item) => (
                <li key={item.id} className="nexo-planner-quick-item">
                  <input
                    type="checkbox"
                    checked={false}
                    disabled={disabled && selectedIds.includes(item.id)}
                    onChange={() => toggleCompleted(item)}
                    aria-label={`Concluir ${item.title}`}
                  />
                  <div className="nexo-planner-quick-copy">
                    <span className="nexo-planner-quick-title">{item.title}</span>
                    <small>{item.targetMinutes} min · {item.priority}</small>
                  </div>
                  <button
                    type="button"
                    className={`nexo-planner-icon-button nexo-planner-primary-action nexo-planner-quick-link${selectedIds.includes(item.id) ? ' selected active is-selected' : ''}`}
                    disabled={disabled || item.completed}
                    aria-label={selectedIds.includes(item.id) ? `Desvincular ${item.title} do foco` : `Vincular ${item.title} ao foco`}
                    onClick={() => toggleSelection(item.id)}
                  >
                    <Target size={18} weight={selectedIds.includes(item.id) ? 'fill' : 'regular'} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <button
            type="button"
            className="primary nexo-welcome-start-button nexo-welcome-neobrutalist-button nexo-planner-quick-more"
            aria-label={quickItems.length > 4 ? `Ver todas as ${quickItems.length} atividades` : 'Abrir planejamento completo'}
            title={quickItems.length > 4 ? `Ver todas as ${quickItems.length} atividades` : 'Abrir planejamento completo'}
            onClick={() => setExpanded(true)}
          >
            <span className="nexo-planner-quick-more-label">Ver mais</span>
            <span className="nexo-welcome-neobrutalist-icon nexo-welcome-neobrutalist-icon-small">
              <CaretDown size={15} aria-hidden="true" />
            </span>
          </button>
        </div>
      )}

      <div className="nexo-planner-create" aria-label="Criar tarefa">
        <ArrowDownRight size={22} aria-hidden="true" />
        <form className="nexo-planner-quick-create" onSubmit={addQuickTask}>
          <input
            type="text"
            value={quickTitle}
            onChange={(event) => setQuickTitle(event.target.value)}
            maxLength="120"
            placeholder="digite o nome da tarefa"
            aria-label="Nome da nova tarefa"
          />
        </form>
        <button type="button" className="primary start" onClick={openCreate}>
          nova tarefa
        </button>
      </div>
      {quickTitle.trim() && (
        <div className="nexo-planner-parsed" aria-label="Interpretação da tarefa" aria-live="polite">
          {[
            ['data', dayLabel(quickPreview.date)],
            ['tempo', `${quickPreview.targetMinutes} min`],
            ['prioridade', priorityLabel(quickPreview.priority).toLowerCase()],
            ...quickPreview.tags.map((tag) => ['etiqueta', `#${tag}`]),
          ].map(([kind, value]) => <span key={`${kind}${value}`}>{value}</span>)}
        </div>
      )}
      {askCompleteId && items.some((item) => item.id === askCompleteId && !item.completed) && (
        <div className="nexo-planner-undo" role="status">
          <span>{`concluiu "${items.find((item) => item.id === askCompleteId).title}"?`}</span>
          <span className="nexo-planner-ask-actions">
            <button type="button" onClick={() => { toggleCompleted(items.find((item) => item.id === askCompleteId)); onResolveAsk?.(); }}>sim</button>
            <button type="button" onClick={() => onResolveAsk?.()}>não</button>
          </span>
        </div>
      )}
      {period === 'dia' && !searching && overdue.length > 0 && filters.status === 'pendentes' && !sectioned && (
        <div className="nexo-planner-overdue" role="status">
          <span>{`${overdue.length} atrasada(s)`}</span>
          <button type="button" onClick={moveOverdueToToday}>mover todas para hoje</button>
        </div>
      )}
      {period === 'dia' && !searching && dayLoad(items, filters.date, capacity).full && (
        <p className="nexo-planner-full" role="status">{`dia cheio: ${dayLoad(items, filters.date, capacity).minutes} de ${capacity} min planejados`}</p>
      )}

      <FilterBar
        filters={filters}
        query={query}
        setFilter={setFilter}
        reset={reset}
        activeCount={activeCount}
        visibleCount={visible.length}
        onPickMonth={() => setPickerOpen((open) => !open)}
      />
      {pickerOpen && (
        <PlannerMonthPicker
          items={items}
          value={filters.date}
          onSelect={(date) => setFilter('date', date)}
          onClose={() => setPickerOpen(false)}
        />
      )}
      {period === 'dia' && !searching && (
        <div className="nexo-planner-strip" role="group" aria-label="Semana">
          {weekStrip(items, filters.date).map(({ date, count }, index) => (
            <button
              key={date}
              type="button"
              className={`${date === filters.date ? 'is-selected ' : ''}${date === today ? 'is-today' : ''}`}
              aria-pressed={date === filters.date}
              aria-label={`${dayLabel(date)}, ${count} tarefa(s) pendente(s)`}
              onClick={() => setFilter('date', date)}
              {...dropProps(date)}
            >
              <small>{WEEKDAY_LABELS[index]}</small>
              <strong>{Number(date.slice(8))}</strong>
              <i aria-hidden="true">{count ? '●'.repeat(Math.min(count, 3)) : '·'}</i>
            </button>
          ))}
        </div>
      )}
      <span className="nexo-filter-results-live" aria-live="polite">
        {visible.length} {visible.length === 1 ? 'tarefa encontrada' : 'tarefas encontradas'}
      </span>

      {period === 'mes' && !searching && (
        <div className="nexo-planner-month" role="grid" aria-label="Calendário do mês">
          <div className="nexo-planner-month-weekdays" aria-hidden="true">
            {WEEKDAY_LABELS.map((label) => <span key={label}>{label}</span>)}
          </div>
          {monthGrid(filters.date).map((week) => (
            <div key={week[0]} className="nexo-planner-month-week" role="row">
              {week.map((day) => {
                const load = dayLoad(items, day, capacity);
                const outside = day.slice(0, 7) !== filters.date.slice(0, 7);
                const top = items.filter((item) => item.date === day && !item.completed)
                  .map((item) => item.priority).sort((a, b) => ['alta', 'media', 'baixa'].indexOf(a) - ['alta', 'media', 'baixa'].indexOf(b))[0];
                return (
                  <button
                    key={day}
                    type="button"
                    role="gridcell"
                    aria-selected={day === filters.date}
                    aria-label={`${dayLabel(day)}, ${load.count} tarefa(s) pendente(s)`}
                    className={`${day === filters.date ? 'is-selected ' : ''}${day === today ? 'is-today ' : ''}${outside ? 'is-outside' : ''}`}
                    onClick={() => setFilter('date', day)}
                    {...dropProps(day)}
                  >
                    {Number(day.slice(8))}
                    <i className={top ? `is-${top}` : ''} aria-hidden="true" />
                  </button>
                );
              })}
            </div>
          ))}
          <h3 className="nexo-planner-day-title">{dayLabel(filters.date)}</h3>
        </div>
      )}

      {error && <p role="alert">{error}</p>}
      {undo && (
        <div className="nexo-planner-undo" role="status">
          <span>{undo.label}</span>
          <button type="button" onClick={undoRemove}>desfazer</button>
        </div>
      )}

      {shownCount === 0 && period !== 'semana' ? (
        <div className="nexo-planner-empty">
          {searching ? (
            <>
              <p>nada encontrado</p>
              <button type="button" onClick={() => { setQuickTitle(filters.q); }}>criar tarefa com esse nome</button>
            </>
          ) : items.length === 0 ? (
            <p>o que você quer fazer hoje? digite acima, por exemplo: “estudar 25m !! #foco”.</p>
          ) : filters.status === 'pendentes' ? <p>tudo feito por aqui 🎉</p> : <p>Nenhuma atividade corresponde aos filtros.</p>}
        </div>
      ) : (
        <>
        <div className="nexo-planner-items">
          {renderRows((item) => {
            const progress = planTimeMetrics(item, sessions);
            const isSelected = selectedIds.includes(item.id);
            const isLinkedActive = disabled && isSelected;
            const isExpanded = expandedItemId === item.id;
            const status = item.completed
              ? 'Concluída'
              : isOverdue(item, today) ? 'Atrasada' : 'Pendente';

            return (
              <article
                className={`nexo-planner-item${item.completed ? ' is-completed' : ''}${isSelected ? ' is-selected' : ''}${isExpanded ? ' is-expanded' : ''}${swipeState?.id === item.id ? ' is-swiping' : ''}`}
                key={item.id}
                style={swipeState?.id === item.id ? { transform: `translateX(${swipeState.dx}px)` } : undefined}
                onClick={(event) => toggleItemExpanded(event, item)}
                {...swipeHandlers(item, isLinkedActive)}
              >
                {editingId === item.id && draft && !editorOpen ? (
                  <form className="nexo-planner-edit" onSubmit={saveEdit}>
                    <label>
                      Título
                      <input
                        className="nexo-welcome-neobrutalist-input"
                        aria-label="Editar título"
                        maxLength="120"
                        required
                        value={draft.title}
                        onChange={(event) => setDraft((current) => ({
                          ...current, title: event.target.value,
                        }))}
                      />
                    </label>
                    <label>
                      Data
                      <input
                        aria-label="Editar data"
                        type="date"
                        required
                        value={draft.date}
                        onChange={(event) => setDraft((current) => ({
                          ...current, date: event.target.value,
                        }))}
                      />
                    </label>
                    <label>
                      Meta (min)
                      <input
                        className="nexo-welcome-neobrutalist-input"
                        aria-label="Editar meta"
                        type="number"
                        min="1"
                        max="480"
                        required
                        value={draft.targetMinutes}
                        onChange={(event) => setDraft((current) => ({
                          ...current, targetMinutes: event.target.value,
                        }))}
                      />
                    </label>
                    <label className="nexo-planner-priority-field">
                      Prioridade
                      <div className={`nexo-planner-select nexo-welcome-select${priorityMenu === 'edit' ? ' is-open' : ''}`}>
                        <button
                          className="nexo-welcome-select-trigger"
                          type="button"
                          aria-haspopup="listbox"
                          aria-expanded={priorityMenu === 'edit'}
                          onClick={() => setPriorityMenu(priorityMenu === 'edit' ? null : 'edit')}
                        >
                          {priorityLabel(draft.priority)}
                          <span className="nexo-planner-select-icon" aria-hidden="true">
                            <CaretDown size={15} weight="bold" />
                          </span>
                        </button>
                        <div className={`nexo-welcome-select-menu${priorityMenu === 'edit' ? ' is-visible' : ''}`} role="listbox">
                          {priorities.map(([value, label]) => (
                            <button
                              key={value}
                              type="button"
                              role="option"
                              aria-selected={draft.priority === value}
                              className={draft.priority === value ? 'is-selected' : ''}
                              onClick={() => {
                                setDraft((current) => ({ ...current, priority: value }));
                                setPriorityMenu(null);
                              }}
                            >
                              {label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </label>
                    <div className="nexo-planner-actions">
                      <button className="primary nexo-welcome-neobrutalist-button" type="submit">
                        Salvar
                      </button>
                      <button className="secondary nexo-planner-edit-cancel" type="button" onClick={cancelEdit}>
                        Cancelar
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    <div className="nexo-planner-item-top">
                      <div className="nexo-planner-item-title">
                        <span
                          className="nexo-planner-grip"
                          draggable={!isLinkedActive}
                          role="img"
                          aria-label={`Arrastar ${item.title} para outro dia`}
                          onDragStart={(event) => {
                            event.dataTransfer.setData('text/plain', item.id);
                            event.dataTransfer.effectAllowed = 'move';
                          }}
                        >
                          <DotsSixVertical size={14} weight="bold" aria-hidden="true" />
                        </span>
                        <button
                          type="button"
                          className={`nexo-planner-check${item.completed ? ' is-completed' : ''}`}
                          role="checkbox"
                          aria-checked={item.completed}
                          disabled={isLinkedActive}
                          aria-label={`${item.completed ? 'Reabrir' : 'Concluir'} ${item.title}`}
                          onClick={() => toggleCompleted(item)}
                        >
                          {item.completed && <Check size={13} weight="bold" aria-hidden="true" />}
                        </button>
                        {inlineEditingId === item.id ? (
                          <form
                            className="nexo-planner-inline-title-form"
                            onSubmit={(event) => saveInlineTitle(event, item)}
                          >
                            <input
                              value={inlineTitle}
                              maxLength="120"
                              autoFocus
                              aria-label={`Editar título de ${item.title}`}
                              style={{ fontSize: '12px', fontWeight: 400, lineHeight: 1.2 }}
                              onKeyDown={(event) => {
                                if (event.key === 'Escape') {
                                  event.preventDefault();
                                  cancelInlineTitleEdit();
                                }
                              }}
                              onChange={(event) => setInlineTitle(event.target.value)}
                            />
                          </form>
                        ) : (
                          <button
                            type="button"
                            className="nexo-planner-title-toggle"
                            disabled={isLinkedActive}
                            aria-expanded={isExpanded}
                            onClick={() => startInlineTitleEdit(item)}
                          >
                            <strong className={item.completed ? 'is-completed' : ''}>{item.title}</strong>
                          </button>
                        )}
                      </div>
                      <span className={`nexo-planner-status${item.completed ? ' is-completed' : ''}`}>{status}</span>
                      {!item.completed && onStart && (
                        <button
                          type="button"
                          className="nexo-planner-icon-button nexo-planner-play"
                          disabled={disabled}
                          aria-label={`Iniciar foco com ${item.title}`}
                          title="Iniciar foco com esta tarefa"
                          onClick={() => onStart(item)}
                        >
                          <Play size={16} weight="fill" aria-hidden="true" />
                        </button>
                      )}
                      {!item.completed && item.deckId && navigate && safeDecks.some((deck) => deck.id === item.deckId) && (
                        <button
                          type="button"
                          className="nexo-planner-icon-button nexo-planner-deck"
                          aria-label={`Estudar deck ${safeDecks.find((deck) => deck.id === item.deckId).name}`}
                          title="Abrir modo estudo"
                          onClick={() => navigate('Regras', { studyDeck: item.deckId })}
                        >
                          <Cards size={16} aria-hidden="true" />
                        </button>
                      )}
                    </div>
                    <div
                      className={`nexo-planner-progress${item.completed ? ' is-completed' : ''}`}
                      role="progressbar"
                      aria-label={`Progresso de ${item.title}${item.completed ? ' concluída' : ''}`}
                      aria-valuenow={progress.percent}
                      aria-valuemin="0"
                      aria-valuemax="100"
                    >
                      <span style={{ width: `${progress.percent}%` }} />
                    </div>
                    <p className="nexo-planner-item-tags">
                      <span className="nexo-planner-item-summary">
                        {formatDate(item.date)}
                        {' • '}
                        <b className={`nexo-planner-priority is-${item.priority}`}>{priorityLabel(item.priority).toLowerCase()}</b>
                        {' • '}
                        {Math.floor(progress.recordedSeconds / 60)}min/{item.targetMinutes}min
                        {!progress.reached && ` · faltam ${Math.ceil(progress.remainingSeconds / 60)}min`}
                        {' • '}
                        <span className={isOverdue(item, today) ? 'is-overdue' : ''}>{relativeDay(item.date, today)}</span>
                        {item.subtasks?.length > 0 && ` · ▣ ${subtaskProgress(item).done}/${subtaskProgress(item).total}`}
                      </span>
                      {item.repeat && (
                        <span aria-label={`Repete: ${item.repeat}`}>
                          <Repeat size={11} aria-hidden="true" />{` ${{ diaria: 'dia', semanal: 'semana', mensal: 'mês' }[item.repeat]}`}
                        </span>
                      )}
                      {(item.tags || []).map((tag) => <span key={tag}>{`#${tag}`}</span>)}
                    </p>
                    {isExpanded && (
                      <>
                        <p className="nexo-planner-item-notes">{item.notes || 'sem notas adicionadas.'}</p>
                        <ul className="nexo-planner-subtasks" aria-label={`Subtarefas de ${item.title}`}>
                          {(item.subtasks || []).map((subtask) => (
                            <li key={subtask.id}>
                              <label>
                                <input
                                  type="checkbox"
                                  checked={subtask.done}
                                  onChange={() => patchItem(item.id, (current) => toggleSubtask(current, subtask.id))}
                                />
                                <span className={subtask.done ? 'is-completed' : ''}>{subtask.title}</span>
                              </label>
                              <button
                                type="button"
                                aria-label={`Remover subtarefa ${subtask.title}`}
                                onClick={() => patchItem(item.id, (current) => removeSubtask(current, subtask.id))}
                              >
                                <X size={12} aria-hidden="true" />
                              </button>
                            </li>
                          ))}
                        </ul>
                        <form className="nexo-planner-subtask-form" onSubmit={(event) => submitSubtask(event, item)}>
                          <input
                            value={subtaskTitle}
                            maxLength="120"
                            placeholder="+ subtarefa"
                            aria-label={`Nova subtarefa de ${item.title}`}
                            onChange={(event) => setSubtaskTitle(event.target.value)}
                          />
                        </form>
                        <div className="nexo-planner-actions">
                          <button
                            type="button"
                            className={`nexo-planner-icon-button nexo-planner-link-action${isSelected ? ' selected' : ''}`}
                            disabled={disabled || item.completed}
                            onClick={() => toggleSelection(item.id)}
                            aria-pressed={isSelected}
                            aria-label={isSelected ? `Desvincular ${item.title}` : `Vincular ${item.title}`}
                            title={isSelected ? 'Desvincular atividade' : 'Vincular atividade'}
                          >
                            <Target size={18} weight={isSelected ? 'fill' : 'regular'} aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            className="nexo-planner-icon-button nexo-planner-info-button"
                            onClick={() => setDetailsId(item.id)}
                            aria-label={`Ver informações de ${item.title}`}
                            title="Ver informações"
                          >
                            <Info size={18} aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            className="nexo-planner-icon-button nexo-planner-edit-button"
                            disabled={isLinkedActive}
                            onClick={() => edit(item)}
                            aria-label={`Editar detalhes de ${item.title}`}
                            title="Editar tarefa"
                          >
                            <PencilSimple size={18} aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            className="nexo-planner-icon-button danger nexo-planner-delete-button"
                            disabled={isLinkedActive}
                            onClick={() => remove(item)}
                            aria-label={`Excluir ${item.title}`}
                            title="Excluir"
                          >
                            <Trash size={18} aria-hidden="true" />
                          </button>
                        </div>
                      </>
                    )}
                  </>
                )}
                {postponeId === item.id && (
                  <div className="nexo-planner-postpone" role="group" aria-label={`Adiar ${item.title}`}>
                    <button type="button" onClick={() => postpone(item, 'amanha')}>amanhã</button>
                    <button type="button" onClick={() => postpone(item, 'semana')}>semana que vem</button>
                    <button type="button" className="danger" onClick={() => remove(item)}>excluir</button>
                    <button type="button" onClick={() => setPostponeId(null)}>cancelar</button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
        </>
      )}

      <TaskEditorDrawer
        open={editorOpen}
        editingId={editingId}
        editorValues={editorValues}
        error={error}
        onClose={closeEditor}
        onSubmit={editingId ? saveEdit : add}
        onFieldChange={updateEditorField}
        priorities={priorities}
        decks={safeDecks}
      />

      <TaskDetailsDrawer
        item={detailsItem}
        sessions={sessions}
        priorityLabel={priorityLabel}
        formatDate={formatDate}
        formatCreatedAt={formatCreatedAt}
        formatDuration={formatDuration}
        onClose={() => setDetailsId(null)}
        onEdit={edit}
      />
    </section>
  );
}
