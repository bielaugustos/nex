import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Cards, CaretDown, ChatTeardrop, Check, CheckSquare, DotsSixVertical, Info, PencilSimple, Plus, Target, Trash, X,
} from '@phosphor-icons/react';
import FilterBar from './FilterBar.jsx';
import Modal from './Modal.jsx';
import PlannerMonthPicker from './PlannerMonthPicker.jsx';
import TaskEditorDrawer from './TaskEditorDrawer.jsx';
import TaskDetailsDrawer from './TaskDetailsDrawer.jsx';
import { openPagesEditor } from '../lib/pagesRoute.js';
import {
  applyFilters, createPlanItem, dayLoad, filterAndSortPlan, isOverdue, localDate, monthGrid,
  moveToDate, normalizeCapacity, parseQuickTask, planTimeMetrics, removeSubtask, shiftDate, subtaskProgress,
  summarizeTimeGoals, toggleCompleted as toggleDone, toggleSubtask, weekDates, weekStrip,
} from '../models/plan.js';
import { useTaskFilters } from '../hooks/useTaskFilters.js';
import { useStored } from '../hooks/useStored.js';
import { createDiaryEntry } from '../lib/diaryEntries.js';
import '../styles/focusPlanner.css';
import '../styles/diaryCalendar.css';

const priorities = [['alta', 'Alta'], ['media', 'Média'], ['baixa', 'Baixa']];
const SWIPE_DISTANCE = 80;
const EMPTY_EXTRAS = {
  tagsText: '', repeat: '', startTime: '', endTime: '', deckId: '', undated: false, subtasks: [],
};
const UNDO_MS = 5000;
const WEEKDAY_LABELS = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'];
const WEEK_STRIP_LABELS = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'];
const REORDER_MIME = 'application/x-nexo-task-reorder';
const SUBTASK_REORDER_MIME = 'application/x-nexo-subtask-reorder';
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
  endTime: values.endTime || null,
  subtasks: values.subtasks || [],
});

export default function FocusPlanner({
  items, setItems, sessions, selectedIds, setSelectedIds, disabled, navigate, askCompleteId, onResolveAsk,
  onDateChange, fixedPeriod = '', fixedFilter = '', pageTitle = null, topContent = null, summaryHidden = false,
}) {
  const [taskDate, setTaskDate] = useState(localDate());
  const [title, setTitle] = useState('');
  const [quickTitle, setQuickTitle] = useState('');
  const quickInputRef = useRef(null);
  const [notes, setNotes] = useState('');
  const [targetMinutes, setTargetMinutes] = useState(0);
  const [priority, setPriority] = useState('media');
  const [editingId, setEditingId] = useState(null);
  const [draft, setDraft] = useState(null);
  const [error, setError] = useState('');
  const [expanded] = useState(true);
  const [priorityMenu, setPriorityMenu] = useState(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [detailsId, setDetailsId] = useState(null);
  const [expandedItemIds, setExpandedItemIds] = useState(() => new Set());
  const [inlineEditingId, setInlineEditingId] = useState(null);
  const [inlineTitle, setInlineTitle] = useState('');
  const {
    filters, query, setFilter, reset, activeCount,
  } = useTaskFilters();
  useEffect(() => {
    if (fixedPeriod && filters.period !== fixedPeriod) setFilter('period', fixedPeriod);
  }, [fixedPeriod, filters.period, setFilter]);
  const [undo, setUndo] = useState(null);
  const [storedCapacity] = useStored('plan-capacity', 120);
  const [decks] = useStored('flashcard-decks', []);
  const [extras, setExtras] = useState(EMPTY_EXTRAS);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [controlsOpen, setControlsOpen] = useState(false);
  const [weekHintSeen, setWeekHintSeen] = useStored('week-hint-seen', false);
  const [collapsed, setCollapsed] = useState({ upcoming: true, undated: false });
  const [swipeState, setSwipeState] = useState(null);
  const [draggedId, setDraggedId] = useState(null);
  const [dropTargetId, setDropTargetId] = useState(null);
  const [draggedSubtask, setDraggedSubtask] = useState(null);
  const [dropTargetSubtask, setDropTargetSubtask] = useState(null);
  const [bulkSelectedIds, setBulkSelectedIds] = useState([]);
  const [bulkSelectionMode, setBulkSelectionMode] = useState(false);
  const swipe = React.useRef(null);
  const capacity = normalizeCapacity(storedCapacity);
  const safeDecks = Array.isArray(decks) ? decks : [];
  const today = localDate();
  const quickTaskDate = fixedFilter === 'recurring' ? today : filters.date;
  const viewFilters = {
    ...filters,
    ...(fixedPeriod === 'semana' ? { status: 'todas' } : {}),
    ...(fixedFilter === 'completed' ? { status: 'concluidas', period: 'todos' } : {}),
    ...(fixedFilter === 'priority' ? { status: 'pendentes', period: 'todos', priority: ['alta'] } : {}),
    ...(fixedFilter === 'recurring' ? { status: 'todas', period: 'todos' } : {}),
  };
  const period = fixedPeriod || viewFilters.period;
  const [weekHintOpen, setWeekHintOpen] = useState(false);
  const [inlineCreateOpen, setInlineCreateOpen] = useState(false);
  const [inlineCreateText, setInlineCreateText] = useState('');
  const [inlineCreateType, setInlineCreateType] = useState('tarefa');
  const [inlineStartTime, setInlineStartTime] = useState('');
  const [inlineEndTime, setInlineEndTime] = useState('');
  const [inlineDuration, setInlineDuration] = useState(null);
  const [diaryEntries, setDiaryEntries] = useStored('diary-entries', []);
  const weekHintVisible = period === 'semana' && (weekHintSeen !== true || weekHintOpen);
  const closeWeekHint = () => { setWeekHintSeen(true); setWeekHintOpen(false); };
  const searching = Boolean(filters.q);
  const listFilters = period === 'mes' ? { ...viewFilters, period: 'dia' } : viewFilters;
  const sectioned = period === 'dia' && !searching;
  const filteredVisible = applyFilters(items, {
    ...listFilters,
    linkedIds: selectedIds,
    includeUndated: !searching && !sectioned,
  });
  const visible = fixedFilter === 'recurring'
    ? filteredVisible.filter((item) => item.repeat
      && (!item.completed || item.date === today || (item.completedAt && localDate(new Date(item.completedAt)) === today)))
    : filteredVisible;
  const quickPreview = useMemo(() => parseQuickTask(quickTitle, quickTaskDate), [quickTitle, quickTaskDate]);
  const overdue = items.filter((item) => isOverdue(item, today));
  const allPeriod = sectioned
    ? applyFilters(items, { ...viewFilters, status: 'todas', period: 'todos', linkedIds: selectedIds })
    : [];
  const allPending = allPeriod.filter((item) => !item.completed);
  const undatedItems = items.filter((item) => (
    !item.date
    && !item.completed
    && filters.status !== 'concluidas'
    && (filters.status !== 'vinculadas' || selectedIds.includes(item.id))
  ));
  const sections = sectioned ? [
    {
      key: 'undated', label: 'sem data', date: '', items: undatedItems,
    },
    {
      key: 'overdue', label: 'atrasadas', date: null, items: allPending.filter((item) => isOverdue(item, today) && item.date !== filters.date),
    },
    {
      key: 'day',
      label: filters.date === today ? 'hoje' : dayLabel(filters.date),
      date: filters.date,
      items: visible.filter((item) => !item.completed),
    },
    {
      key: 'completed', label: 'concluídos', date: null,
      items: allPeriod.filter((item) => (
        item.completed
        && (filters.status === 'todas'
          || item.date === filters.date
          || !item.date
          || (Number.isFinite(Number(item.completedAt))
            && localDate(Number(item.completedAt)) === filters.date))
      )),
    },
    {
      key: 'upcoming', label: 'próximas', date: null, items: allPending.filter((item) => item.date > filters.date).sort((a, b) => a.date.localeCompare(b.date)),
    },
  ] : [];
  const shownCount = sectioned ? sections.reduce((total, section) => total + section.items.length, 0) : visible.length;
  const pendingPeriodItems = visible.filter((item) => !item.completed);
  const dayWidgetItems = items.filter((item) => item.date === filters.date);
  const dayWidgetCompleted = dayWidgetItems.filter((item) => item.completed).length;
  const dayWidgetTotal = dayWidgetItems.length;
  const dayWidgetProgress = dayWidgetTotal
    ? Math.round((dayWidgetCompleted / dayWidgetTotal) * 100)
    : 0;
  const timeGoals = summarizeTimeGoals(visible, sessions);
  const weeklySummaryItems = fixedPeriod === 'semana'
    ? applyFilters(items, { ...viewFilters, status: 'todas', period: 'semana', linkedIds: selectedIds })
    : [];
  const weekDone = weeklySummaryItems.filter((item) => item.completed).length;
  const summaryProgress = fixedPeriod === 'semana'
    ? (weeklySummaryItems.length ? Math.round((weekDone / weeklySummaryItems.length) * 100) : 0)
    : dayWidgetProgress;
  const pendingTimeGoals = summarizeTimeGoals(pendingPeriodItems, sessions);
  const summaryText = `${Math.floor(pendingTimeGoals.plannedSeconds / 60)}min | ${pendingPeriodItems.filter((item) => item.priority === 'alta').length} alta (${pendingPeriodItems.length} tarefas totais)`;
  const quickItems = filterAndSortPlan(pendingPeriodItems, {
    status: 'all', priority: 'all', sortBy: 'priority',
  });
  const isFixedDateView = ['dia', 'semana'].includes(fixedPeriod)
    || ['priority', 'recurring', 'completed'].includes(fixedFilter);
  const showSummary = !summaryHidden && !(fixedFilter === 'priority' && visible.length === 0);
  const priorityLabel = (value) => priorities.find(([key]) => key === value)?.[1] || 'Média';

  const add = (event) => {
    event.preventDefault();
    try {
      const item = createPlanItem(editorPayload(
        editorValues.undated ? { ...editorValues, date: '' } : editorValues,
      ));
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
      const parsed = parseQuickTask(quickTitle, quickTaskDate);
      const item = createPlanItem({
        title: parsed.title,
        date: quickTaskDate,
        targetMinutes: parsed.targetMinutes,
        priority: fixedFilter === 'priority' ? 'alta' : 'baixa',
        tags: parsed.tags,
        repeat: fixedFilter === 'recurring' ? 'diaria' : null,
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
      endTime: item.endTime || '',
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
      const payload = editorPayload(draft);
      const next = createPlanItem({
        ...current, ...payload,
        ...(payload.notes !== current.notes ? { noteBlockStyles: [] } : {}),
      });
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
    setTargetMinutes(0);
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
  const formatDate = (value) => dayLabel(value);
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

  const toggleBulkSelection = (id) => {
    setBulkSelectedIds((current) => {
      const next = current.includes(id)
        ? current.filter((selectedId) => selectedId !== id)
        : [...current, id];
      if (!next.length) setBulkSelectionMode(false);
      return next;
    });
  };

  const startInlineTitleEdit = (item) => {
    setExpandedItemIds((current) => new Set(current).add(item.id));
    setInlineEditingId(item.id);
    setInlineTitle(item.title);
    setError('');
  };

  const cancelInlineTitleEdit = () => {
    setInlineEditingId(null);
    setInlineTitle('');
    setExpandedItemIds((current) => {
      const next = new Set(current);
      if (inlineEditingId) next.delete(inlineEditingId);
      return next;
    });
    setError('');
  };

  useEffect(() => {
    if (!expandedItemIds.size) return undefined;
    const handleOutsidePointerDown = (event) => {
      if (document.activeElement?.matches?.("input:not([type='checkbox']), textarea")) return;
      if (
        event.target?.closest?.('.nexo-planner-item')
        || event.target?.closest?.('.overlay, .dialog, .nexo-task-editor-overlay, .nexo-task-editor-drawer')
      ) return;
      setExpandedItemIds(new Set());
      setInlineEditingId(null);
      setInlineTitle('');
    };
    document.addEventListener('pointerdown', handleOutsidePointerDown);
    return () => document.removeEventListener('pointerdown', handleOutsidePointerDown);
  }, [expandedItemIds]);

  const toggleItemExpanded = (event, item) => {
    if (event.target?.closest?.('button, input, textarea, select, a, label, form')) return;
    setInlineEditingId(null);
    setInlineTitle('');
    setExpandedItemIds((current) => {
      const next = new Set(current);
      if (next.has(item.id)) next.delete(item.id);
      else next.add(item.id);
      return next;
    });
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
      if (document.activeElement?.matches?.("input:not([type='checkbox']), textarea")) return;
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
    setExpandedItemIds((current) => {
      const next = new Set(current);
      ids.forEach((id) => next.delete(id));
      return next;
    });
    setUndo({ label, entries, selected });
    window.clearTimeout(undoTimer.current);
    undoTimer.current = window.setTimeout(() => setUndo(null), UNDO_MS);
  };

  const remove = (item) => removeMany([item], `"${item.title}" excluída`);

  const bulkItems = items.filter((item) => bulkSelectedIds.includes(item.id));

  useEffect(() => {
    setBulkSelectedIds((current) => current.filter((id) => items.some((item) => item.id === id)));
  }, [items]);

  const duplicateSelected = () => {
    if (!bulkItems.length) return;
    const copies = bulkItems.map((item) => createPlanItem({
      ...item,
      id: undefined,
      title: `${item.title} (cópia)`,
      completed: false,
      completedAt: undefined,
      subtasks: (item.subtasks || []).map((subtask) => ({ title: subtask.title, done: false })),
    }));
    setItems((previous) => [...previous, ...copies]);
    setBulkSelectedIds([]);
    setBulkSelectionMode(false);
  };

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

  const reorderItems = (sourceId, targetId) => {
    if (!sourceId || !targetId || sourceId === targetId) return;
    const source = items.find((item) => item.id === sourceId);
    const target = items.find((item) => item.id === targetId);
    if (!source || !target || source.completed !== target.completed || (source.date || '') !== (target.date || '')) return;
    setItems((previous) => {
      const sourceIndex = previous.findIndex((item) => item.id === sourceId);
      const targetIndex = previous.findIndex((item) => item.id === targetId);
      if (sourceIndex < 0 || targetIndex < 0) return previous;
      const next = [...previous];
      const [moved] = next.splice(sourceIndex, 1);
      next.splice(next.findIndex((item) => item.id === targetId), 0, moved);
      return next;
    });
    setFilter('sort', { key: 'manual', dir: 'asc' });
  };

  const reorderSubtasks = (itemId, sourceId, targetId) => {
    if (!sourceId || !targetId || sourceId === targetId) return;
    setItems((previous) => previous.map((item) => {
      if (item.id !== itemId || !Array.isArray(item.subtasks)) return item;
      const sourceIndex = item.subtasks.findIndex((subtask) => subtask.id === sourceId);
      const targetIndex = item.subtasks.findIndex((subtask) => subtask.id === targetId);
      if (sourceIndex < 0 || targetIndex < 0) return item;
      const subtasks = [...item.subtasks];
      const [moved] = subtasks.splice(sourceIndex, 1);
      subtasks.splice(subtasks.findIndex((subtask) => subtask.id === targetId), 0, moved);
      return { ...item, subtasks };
    }));
  };

  const dropProps = (date) => ({
    onDragOver: (event) => {
      if (event.dataTransfer?.types.includes(REORDER_MIME)) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      event.preventDefault();
    },
    onDrop: (event) => {
      event.preventDefault();
      if (event.dataTransfer?.types.includes(REORDER_MIME)) {
        event.stopPropagation();
        return;
      }
      moveItem(event.dataTransfer?.getData('text/plain'), date);
    },
  });

  const finishSwipe = (item) => {
    const state = swipe.current;
    swipe.current = null;
    const dx = swipeState?.id === item.id ? swipeState.dx : 0;
    setSwipeState(null);
    if (!state?.active) return;
    if (dx >= SWIPE_DISTANCE) toggleCompleted(item);
    else if (dx <= -SWIPE_DISTANCE) {
      setBulkSelectionMode(true);
      setBulkSelectedIds((current) => (current.includes(item.id) ? current : [...current, item.id]));
    }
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

  const toggleSection = (key) => setCollapsed((current) => ({ ...current, [key]: !current[key] }));

  const patchItem = (id, change) => setItems((previous) => previous.map((current) => (
    current.id === id ? change(current) : current
  )));

  const moveOverdueToToday = () => setItems((previous) => previous.map((item) => (
    isOverdue(item, today) ? { ...item, date: today } : item
  )));

  const discardInlineCreate = () => {
    setInlineCreateOpen(false);
    setInlineCreateText('');
    setInlineStartTime('');
    setInlineEndTime('');
    setInlineDuration(null);
  };

  const formatClock = (value) => `${String(value.getHours()).padStart(2, '0')}:${String(value.getMinutes()).padStart(2, '0')}`;

  const selectInlineType = (type) => {
    setInlineCreateType(type);
    if (type !== 'tarefa') {
      setInlineStartTime('');
      setInlineEndTime('');
      setInlineDuration(null);
      return;
    }
    const now = new Date();
    setInlineStartTime(formatClock(now));
    setInlineEndTime(formatClock(new Date(now.getTime() + 25 * 60000)));
    setInlineDuration(25);
  };

  const pickInlineDuration = (minutes) => {
    const start = new Date();
    if (inlineStartTime) {
      const [hours, mins] = inlineStartTime.split(':').map(Number);
      start.setHours(hours, mins, 0, 0);
    }
    setInlineStartTime(formatClock(start));
    setInlineEndTime(formatClock(new Date(start.getTime() + minutes * 60000)));
    setInlineDuration(minutes);
  };

  const clockMinutes = (value) => Number(value.slice(0, 2)) * 60 + Number(value.slice(3));

  const saveInlineCreate = (event) => {
    event.preventDefault();
    try {
      const text = inlineCreateText.trim();
      if (inlineCreateType === 'nota') {
        const entry = createDiaryEntry({ title: 'nota', body: text }, new Date(`${filters.date}T12:00:00`).getTime());
        setDiaryEntries((previous) => [entry, ...(Array.isArray(previous) ? previous : [])]);
      } else {
        const targetMinutes = inlineStartTime && inlineEndTime && clockMinutes(inlineEndTime) > clockMinutes(inlineStartTime)
          ? clockMinutes(inlineEndTime) - clockMinutes(inlineStartTime)
          : 25;
        const item = createPlanItem({
          title: text,
          date: filters.date,
          startTime: inlineStartTime || undefined,
          endTime: inlineEndTime || undefined,
          targetMinutes,
          priority: 'media',
        });
        setItems((previous) => [...previous, item]);
      }
      discardInlineCreate();
      setError('');
    } catch (caughtError) {
      setError(caughtError.message);
    }
  };

  const createOn = (date) => {
    openCreate();
    setTaskDate(date);
  };

  const dayHeader = (date) => {
    const load = dayLoad(items, date, capacity);
    const weekday = new Date(`${date}T12:00:00`).getDay();
    const dayItems = items.filter((item) => item.date === date);
    const isComplete = dayItems.length > 0 && dayItems.every((item) => item.completed);
    return (
      <header className={`nexo-planner-day-head${date === today ? ' is-today' : ''}${load.full ? ' is-full' : ''}${weekday === 0 || weekday === 6 ? ' is-weekend' : ''}${isComplete ? ' is-complete' : ''}`}>
        <strong>{dayLabel(date)}{date === today ? ' · hoje' : ''}</strong>
        <button type="button" className="nexo-planner-day-add" aria-label={`Nova tarefa em ${dayLabel(date)}`} onClick={() => createOn(date)}>
          <Plus size={14} aria-hidden="true" />
        </button>
      </header>
    );
  };

  const renderRows = (renderItem) => {
    const renderUndatedSection = (undatedItems) => (
      undatedItems.length > 0 && (
        <div key="undated" className="nexo-planner-section is-undated" role="group" aria-label="Sem data">
          <button
            type="button"
            className="nexo-planner-section-head"
            aria-expanded={!collapsed.undated}
            onClick={() => toggleSection('undated')}
          >
            <CaretDown size={12} weight="bold" aria-hidden="true" className={collapsed.undated ? 'is-closed' : ''} />
            {`sem data (${undatedItems.length})`}
          </button>
          {!collapsed.undated && undatedItems.map(renderItem)}
        </div>
      )
    );

    if (sectioned) {
      return sections.map((section) => {
        if (!section.items.length && !['day', 'completed'].includes(section.key)) return null;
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
    if (period !== 'semana' && !searching) {
      return [
        ...visible.filter((item) => item.date).map(renderItem),
        renderUndatedSection(visible.filter((item) => !item.date)),
      ];
    }
    const dates = period === 'semana' && !searching
      ? weekDates(filters.date)
      : [...new Set(visible.map((item) => item.date))].sort();
    const datedRows = dates.filter(Boolean).map((date) => (
      <div key={date} className="nexo-planner-day" {...dropProps(date)}>
        {dayHeader(date)}
        {visible.filter((item) => item.date === date).map(renderItem)}
        {period === 'semana' && !searching && (Array.isArray(diaryEntries) ? diaryEntries : [])
          .filter((entry) => localDate(entry?.createdAt) === date)
          .map((entry) => (
            <div key={entry.id} className="nexo-planner-note-row">
              <ChatTeardrop size={14} weight="fill" aria-hidden="true" />
              <span>{entry.body}</span>
            </div>
          ))}
      </div>
    ));
    return [
      ...datedRows,
      renderUndatedSection(visible.filter((item) => !item.date)),
    ];
  };

  return (
    <section
      className={`nexo-planner${expanded ? '' : ' is-collapsed'}${isFixedDateView && showSummary ? ' has-fixed-summary' : ''}`}
      data-controls-open={controlsOpen ? 'true' : 'false'}
      aria-label="Planejamento diário e semanal"
    >
      <FilterBar
        filters={filters}
        query={query}
        setFilter={setFilter}
        reset={reset}
        activeCount={activeCount}
        visibleCount={visible.length}
        onPickMonth={() => setPickerOpen((open) => !open)}
        onDateChange={onDateChange}
        controlsOpen={controlsOpen}
        onControlsOpenChange={setControlsOpen}
        alwaysShowSearch={false}
      />
      {pickerOpen && (
        <PlannerMonthPicker
          items={items}
          value={filters.date}
          onSelect={(date) => {
            setFilter('date', date);
            onDateChange?.(date);
          }}
          onClose={() => setPickerOpen(false)}
        />
      )}
      {pageTitle && <div className="nexo-planner-page-title">{pageTitle}</div>}
      {!searching && topContent && <div className="nexo-planner-top-content">{topContent}</div>}
      {!searching && (
        <div className="nexo-planner-create is-bottom" aria-label="Criar tarefa">
          <form className="nexo-planner-quick-create" onSubmit={addQuickTask}>
            <input
              ref={quickInputRef}
              type="text"
              value={quickTitle}
              onChange={(event) => setQuickTitle(event.target.value)}
              maxLength="120"
              placeholder="digite o nome da tarefa"
              aria-label="Nome da nova tarefa"
            />
            <span
              className="nexo-planner-quick-underline"
              aria-hidden="true"
              style={{ width: quickTitle.trim() ? `${Math.max(7, quickTitle.length * 7)}px` : 0 }}
            />
          </form>
          {period === 'semana' && (
            <button
              type="button"
              className="focus-home-library-button start-play-button nexo-planner-week-hint-button"
              aria-label="Como ler a semana"
              title="Como ler a semana"
              onClick={() => setWeekHintOpen(true)}
            >
              <Info size={18} aria-hidden="true" />
            </button>
          )}
          <button type="button" className="primary start nexo-planner-new-task" onClick={openCreate}>
            nova tarefa
          </button>
        </div>
      )}

      {period === 'semana' && !searching && (
        <div className="nexo-planner-strip" role="group" aria-label="Semana">
          {weekStrip(items, filters.date).map(({ date, count }, index) => {
            const dayItems = items.filter((item) => item.date === date);
            const pendingItems = dayItems.filter((item) => !item.completed);
            const hasNote = (Array.isArray(diaryEntries) ? diaryEntries : [])
              .some((entry) => localDate(entry?.createdAt) === date);
            const dayPriorities = [
              ...(pendingItems.some((item) => item.priority === 'alta') ? ['alta'] : []),
              ...(pendingItems.some((item) => item.priority !== 'alta') ? ['task'] : []),
              ...(hasNote ? ['note'] : []),
            ];
            const isComplete = dayItems.length > 0 && dayItems.every((item) => item.completed);
            return (
              <button
                key={date}
                type="button"
                className={`${date === filters.date ? 'is-selected ' : ''}${date === today ? 'is-today ' : ''}${isComplete ? 'is-complete' : ''}`}
                aria-pressed={date === filters.date}
                aria-label={`${dayLabel(date)}, ${count} tarefa(s) pendente(s)`}
                onClick={() => {
                  if (date === filters.date) {
                    setInlineCreateOpen((current) => !current);
                    return;
                  }
                  setInlineCreateOpen(false);
                  setFilter('date', date);
                  onDateChange?.(date);
                }}
                {...dropProps(date)}
              >
                <small className={index >= 5 ? 'is-weekend' : ''}>
                  {WEEK_STRIP_LABELS[index]}
                </small>
                <span className="nexo-planner-strip-day-content">
                  <strong className={index >= 5 ? 'is-weekend' : ''}>{Number(date.slice(8))}</strong>
                  <i className={dayPriorities.length || isComplete ? '' : 'is-empty'} aria-hidden="true">
                    {(dayPriorities.length ? dayPriorities : [isComplete ? 'done' : 'empty']).map((priority, dotIndex) => (
                      <span key={`${priority}-${dotIndex}`} className={priority === 'empty' ? '' : `is-${priority}`} />
                    ))}
                  </i>
                </span>
              </button>
            );
          })}
          {inlineCreateOpen && (
            <form className="diary-calendar-inline-create nexo-planner-inline-create" onSubmit={saveInlineCreate}>
              <div className="diary-calendar-inline-create-heading">
                <strong>novo registro</strong>
                <span>{new Date(`${filters.date}T12:00:00`).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' })}</span>
              </div>
              <div className="diary-calendar-inline-create-fields">
                <div className="diary-calendar-inline-tools diary-calendar-history-filters" aria-label="Tipo do novo registro">
                  <button
                    type="button"
                    className={inlineCreateType === 'nota' ? 'is-active' : ''}
                    onClick={() => selectInlineType('nota')}
                  >
                    nota <ChatTeardrop size={12} weight="fill" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className={`is-task${inlineCreateType === 'tarefa' ? ' is-active' : ''}`}
                    onClick={() => selectInlineType('tarefa')}
                  >
                    tarefa <CheckSquare size={12} weight="fill" aria-hidden="true" />
                  </button>
                </div>
                <input
                  autoFocus
                  className="diary-calendar-inline-record-value"
                  aria-label="Nome da nova tarefa"
                  placeholder={inlineCreateType === 'tarefa' ? 'nome da tarefa...' : 'digite uma nota...'}
                  value={inlineCreateText}
                  onChange={(event) => setInlineCreateText(event.target.value)}
                />
                <div className="diary-calendar-inline-time-fields">
                  <label>
                    início
                    <input
                      type="time"
                      aria-label="Tempo de início"
                      value={inlineStartTime}
                      onChange={(event) => { setInlineStartTime(event.target.value); setInlineDuration(null); }}
                    />
                  </label>
                  <label>
                    conclusão
                    <input
                      type="time"
                      aria-label="Tempo de conclusão"
                      value={inlineEndTime}
                      onChange={(event) => { setInlineEndTime(event.target.value); setInlineDuration(null); }}
                    />
                  </label>
                </div>
                {inlineCreateType === 'tarefa' && (
                  <div className="diary-calendar-duration-chips diary-calendar-history-filters" aria-label="Duração rápida">
                    {[15, 25, 45, 60].map((minutes) => (
                      <button
                        key={minutes}
                        type="button"
                        className={inlineDuration === minutes ? 'is-active' : ''}
                        aria-pressed={inlineDuration === minutes}
                        onClick={() => pickInlineDuration(minutes)}
                      >
                        {minutes} min
                      </button>
                    ))}
                  </div>
                )}
                <div className="diary-calendar-inline-create-actions">
                  <button type="button" className="is-secondary" onClick={discardInlineCreate}>descartar</button>
                  <button type="submit" disabled={!inlineCreateText.trim()}>salvar</button>
                </div>
              </div>
            </form>
          )}
        </div>
      )}

      <Modal
        open={weekHintVisible && !searching}
        title="como ler a semana"
        onClose={closeWeekHint}
        className="nexo-planner-week-hint-modal"
        showClose={false}
      >
        <p className="nexo-planner-week-hint-intro">a faixa mostra os 7 dias, de segunda a domingo. cada dia tem número e pontos coloridos.</p>
        <div className="nexo-planner-week-legend">
          <span><i className="is-empty" />sem tarefas</span>
          <span><i className="is-alta" />tarefa de alta prioridade</span>
          <span><i className="is-task" />tarefa pendente</span>
          <span><i className="is-note" />nota</span>
          <span><i className="is-complete" />tarefas concluídas</span>
          <span><i className="is-today" />hoje (número laranja)</span>
          <span><i className="is-weekend" />sáb e dom (vermelho)</span>
        </div>
        <ol className="nexo-planner-week-steps">
          <li><b>toque em um dia</b> para ver as tarefas dele; toque de novo no dia selecionado para adicionar um registro.</li>
          <li><b>use o botão +</b> ao lado do dia para criar uma tarefa já nessa data.</li>
          <li><b>arraste uma tarefa</b> até outro dia da faixa para reagendar.</li>
          <li><b>acompanhe a barra</b> no rodapé para ver o percentual de tarefas concluídas da semana.</li>
        </ol>
        <button
          type="button"
          className="primary start nexo-welcome-start-button nexo-welcome-neobrutalist-button"
          onClick={closeWeekHint}
        >
          entendi
        </button>
      </Modal>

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
                    <small>{item.targetMinutes ? `${item.targetMinutes} min · ` : ''}{item.priority}</small>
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

      {quickTitle.trim() && (
        <div className="nexo-planner-parsed is-bottom" aria-label="Interpretação da tarefa" aria-live="polite">
          {[
            ['data', dayLabel(quickPreview.date)],
            ...(quickPreview.targetMinutes ? [['tempo', `${quickPreview.targetMinutes} min`]] : []),
            ['prioridade', fixedFilter === 'priority' ? 'alta' : 'baixa'],
            ...(fixedFilter === 'recurring' ? [['repetição', '↺ todo dia']] : []),
            ...quickPreview.tags.map((tag) => ['etiqueta', `#${tag}`]),
          ].map(([kind, value]) => (
            <span
              key={`${kind}${value}`}
              className={kind === 'repetição' ? 'nexo-planner-repeat-tag' : undefined}
            >
              {value}
            </span>
          ))}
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

      {bulkSelectionMode && (
        <div className="nexo-planner-bulk-actions" role="toolbar" aria-label="Ações em lote">
          <strong>{bulkSelectedIds.length} selecionada(s)</strong>
          <button
            type="button"
            onClick={() => {
              const selectableIds = items
                .filter((item) => !(disabled && selectedIds.includes(item.id)))
                .map((item) => item.id);
              setBulkSelectedIds(selectableIds);
            }}
            title="Selecionar todas"
          >
            selecionar todas
          </button>
          <button
            type="button"
            disabled={!bulkItems.length}
            onClick={() => { removeMany(bulkItems, `${bulkSelectedIds.length} tarefa(s) excluída(s)`); setBulkSelectionMode(false); }}
            title="Excluir selecionadas"
          >
            excluir
          </button>
          <button type="button" disabled={!bulkItems.length} onClick={duplicateSelected} title="Duplicar selecionadas">
            duplicar
          </button>
          <button type="button" onClick={() => { setBulkSelectedIds([]); setBulkSelectionMode(false); }} title="Sair da seleção">fechar</button>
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
                    onClick={() => {
                      setFilter('date', day);
                      onDateChange?.(day);
                    }}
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
      {shownCount === 0 && period !== 'semana' && !sectioned ? (
        <div className="nexo-planner-empty">
          {searching ? (
            <>
              <p>nada encontrado</p>
              <button
                className="nexo-planner-empty-create"
                type="button"
                onClick={() => {
                  setQuickTitle(filters.q);
                  requestAnimationFrame(() => quickInputRef.current?.focus());
                }}
              >
                criar tarefa com esse nome
              </button>
            </>
          ) : items.length === 0 ? (
            <p>o que você quer fazer hoje? digite abaixo, por exemplo: “estudar 25m !! #foco”.</p>
          ) : filters.status === 'pendentes' ? <p>tudo feito por aqui 🎉</p> : <p>Nenhuma atividade corresponde aos filtros.</p>}
        </div>
      ) : (
        <>
        <div className="nexo-planner-items">
          {renderRows((item) => {
            const progress = planTimeMetrics(item, sessions);
            const isSelected = selectedIds.includes(item.id);
            const isLinkedActive = disabled && isSelected;
            const isExpanded = expandedItemIds.has(item.id);
            const activeSwipe = swipeState?.id === item.id ? swipeState : null;
            const swipeProgress = activeSwipe
              ? Math.min(1, Math.abs(activeSwipe.dx) / SWIPE_DISTANCE)
              : 0;
            const status = item.completed
              ? 'Concluída'
              : isOverdue(item, today) ? 'Atrasada' : 'Pendente';

            return (
              <article
                className={`nexo-planner-item${item.completed ? ' is-completed' : ''}${isSelected ? ' is-selected' : ''}${isExpanded ? ' is-expanded' : ''}${activeSwipe ? ' is-swiping' : ''}`}
                data-dragging={draggedId === item.id ? 'true' : undefined}
                data-drop-target={dropTargetId === item.id ? 'true' : undefined}
                key={item.id}
                style={activeSwipe ? {
                  transform: `translateX(${activeSwipe.dx}px)`,
                  '--swipe-counter-x': `${-activeSwipe.dx}px`,
                  '--swipe-progress': swipeProgress,
                } : undefined}
                onClick={(event) => toggleItemExpanded(event, item)}
                onDragOver={(event) => {
                  if (!event.dataTransfer?.types.includes(REORDER_MIME)) return;
                  event.preventDefault();
                  event.stopPropagation();
                  event.dataTransfer.dropEffect = 'move';
                  const source = items.find((current) => current.id === draggedId);
                  if (
                    source
                    && source.id !== item.id
                    && source.completed === item.completed
                    && (source.date || '') === (item.date || '')
                  ) {
                    setDropTargetId(item.id);
                  } else {
                    setDropTargetId(null);
                  }
                }}
                onDragLeave={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget)) setDropTargetId(null);
                }}
                onDrop={(event) => {
                  if (!event.dataTransfer?.types.includes(REORDER_MIME)) return;
                  event.preventDefault();
                  event.stopPropagation();
                  reorderItems(event.dataTransfer.getData(REORDER_MIME), item.id);
                  setDraggedId(null);
                  setDropTargetId(null);
                }}
                {...swipeHandlers(item, isLinkedActive)}
              >
                {activeSwipe?.dx > 0 && (
                  <span className="nexo-planner-swipe-indicator is-complete" aria-hidden="true">
                    <Check size={18} weight="bold" />
                  </span>
                )}
                {activeSwipe?.dx < 0 && (
                  <span className="nexo-planner-swipe-indicator is-select" aria-hidden="true">
                    <CheckSquare size={18} weight="bold" />
                  </span>
                )}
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
                        {bulkSelectionMode && (
                          <input
                            className="nexo-planner-bulk-check"
                            type="checkbox"
                            checked={bulkSelectedIds.includes(item.id)}
                            onChange={() => toggleBulkSelection(item.id)}
                            aria-label={`Selecionar ${item.title}`}
                          />
                        )}
                        <span
                          className="nexo-planner-grip"
                          draggable={!isLinkedActive}
                          role="img"
                          aria-label={`Arrastar ${item.title} para outro dia`}
                          onDragStart={(event) => {
                            event.stopPropagation();
                            setDraggedId(item.id);
                            setDropTargetId(null);
                            event.dataTransfer.setData(REORDER_MIME, item.id);
                            event.dataTransfer.setData('text/plain', item.id);
                            event.dataTransfer.effectAllowed = 'move';
                          }}
                          onDragEnd={() => {
                            setDraggedId(null);
                            setDropTargetId(null);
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
                          {item.completed && <span className="nexo-planner-check-dot" aria-hidden="true" />}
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
                    {item.subtasks?.length > 0 && (
                      <ul className="nexo-planner-subtasks nexo-planner-subtasks-visible" aria-label={`Subtarefas de ${item.title}`}>
                        {item.subtasks.map((subtask) => (
                          <li
                            key={subtask.id}
                            draggable={!isLinkedActive}
                            data-subtask-dragging={draggedSubtask?.itemId === item.id && draggedSubtask.subtaskId === subtask.id ? 'true' : undefined}
                            data-subtask-drop-target={dropTargetSubtask?.itemId === item.id && dropTargetSubtask.subtaskId === subtask.id ? 'true' : undefined}
                            onDragStart={(event) => {
                              event.stopPropagation();
                              setDraggedSubtask({ itemId: item.id, subtaskId: subtask.id });
                              setDropTargetSubtask(null);
                              event.dataTransfer.setData(SUBTASK_REORDER_MIME, subtask.id);
                              event.dataTransfer.effectAllowed = 'move';
                            }}
                            onDragOver={(event) => {
                              if (!event.dataTransfer?.types.includes(SUBTASK_REORDER_MIME)) return;
                              event.preventDefault();
                              event.stopPropagation();
                              event.dataTransfer.dropEffect = 'move';
                              if (draggedSubtask?.itemId === item.id && draggedSubtask.subtaskId !== subtask.id) {
                                setDropTargetSubtask({ itemId: item.id, subtaskId: subtask.id });
                              }
                            }}
                            onDragLeave={(event) => {
                              if (!event.currentTarget.contains(event.relatedTarget)) setDropTargetSubtask(null);
                            }}
                            onDrop={(event) => {
                              if (!event.dataTransfer?.types.includes(SUBTASK_REORDER_MIME)) return;
                              event.preventDefault();
                              event.stopPropagation();
                              reorderSubtasks(item.id, event.dataTransfer.getData(SUBTASK_REORDER_MIME), subtask.id);
                              setDraggedSubtask(null);
                              setDropTargetSubtask(null);
                            }}
                            onDragEnd={() => {
                              setDraggedSubtask(null);
                              setDropTargetSubtask(null);
                            }}
                          >
                            <span className="nexo-planner-subtask-grip" aria-hidden="true">
                              <DotsSixVertical size={14} weight="bold" />
                            </span>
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
                    )}
                    {isExpanded && (
                      <>
                        <p className="nexo-planner-item-tags">
                          <span className="nexo-planner-item-summary">
                            {item.date && (
                              <>
                                {formatDate(item.date)}
                                {' · '}
                                <span className={isOverdue(item, today) ? 'is-overdue' : ''}>{relativeDay(item.date, today)}</span>
                                {' • '}
                              </>
                            )}
                            <b className={`nexo-planner-priority is-${item.priority}`}>
                              <i aria-hidden="true" />
                              {priorityLabel(item.priority).toLowerCase()}
                            </b>
                          </span>
                          {item.repeat && (
                            <span className="nexo-planner-repeat-tag" aria-label={`Repete: ${item.repeat}`}>
                              <span aria-hidden="true">↺</span>{` ${{ diaria: 'todo dia', semanal: 'toda semana', mensal: 'todo mês' }[item.repeat]}`}
                            </span>
                          )}
                          {(item.tags || []).map((tag) => <span key={tag}>{`#${tag}`}</span>)}
                        </p>
                        <p className="nexo-planner-item-notes">{item.notes || 'sem notas adicionadas.'}</p>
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
              </article>
            );
          })}
        </div>
        </>
      )}

      {showSummary && (
        <div className={`nexo-planner-summary${isFixedDateView ? ' is-fixed-footer' : ''}${fixedPeriod === 'semana' ? ' is-week-view' : ''}`} aria-label="Resumo do planejamento">
          <span
            className="nexo-planner-summary-progress"
            style={{ '--planner-summary-progress': `${summaryProgress}%` }}
            role="img"
            aria-label={summaryText}
          >
            <strong aria-hidden="true">{summaryText}</strong>
            <strong className="nexo-planner-summary-label-fill" aria-hidden="true">{summaryText}</strong>
          </span>
        </div>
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
        onEdit={() => {
          setDetailsId(null);
          openPagesEditor('Foco');
        }}
        onEditTask={edit}
      />
    </section>
  );
}
