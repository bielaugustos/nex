import React, { useEffect, useState } from 'react';
import {
  ArrowDownRight, CaretDown, Check, Info, PencilSimple, Target, Trash,
} from '@phosphor-icons/react';
import FilterBar from './FilterBar.jsx';
import TaskEditorDrawer from './TaskEditorDrawer.jsx';
import TaskDetailsDrawer from './TaskDetailsDrawer.jsx';
import {
  applyFilters, createPlanItem, filterAndSortPlan, localDate, planTimeMetrics,
  summarizePlan, summarizeTimeGoals,
} from '../models/plan.js';
import { useTaskFilters } from '../hooks/useTaskFilters.js';
import '../styles/focusPlanner.css';

const priorities = [['alta', 'Alta'], ['media', 'Média'], ['baixa', 'Baixa']];

export default function FocusPlanner({
  items, setItems, sessions, selectedIds, setSelectedIds, disabled,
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
  const visible = applyFilters(items, { ...filters, linkedIds: selectedIds });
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
      const item = createPlanItem({
        title, notes, date: taskDate, targetMinutes, priority,
      });
      setItems((previous) => [...previous, item]);
      setTitle('');
      setNotes('');
      setError('');
      setEditorOpen(false);
    } catch (caughtError) {
      setError(caughtError.message);
    }
  };

  const addQuickTask = (event) => {
    event.preventDefault();
    try {
      const item = createPlanItem({
        title: quickTitle,
        date: filters.date,
        targetMinutes: 25,
        priority: 'media',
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
      date: item.date,
      targetMinutes: item.targetMinutes,
      priority: item.priority,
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
      const next = createPlanItem({ ...current, ...draft });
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
  const formatDate = (value) => new Date(`${value}T12:00:00`).toLocaleDateString('pt-BR');
  const formatCreatedAt = (value) => new Date(value || Date.now()).toLocaleDateString('pt-BR');
  const formatDuration = (seconds) => `${Math.floor(seconds / 60)} min`;
  const editorValues = editingId && draft
    ? draft
    : { title, notes, date: taskDate, targetMinutes, priority };
  const updateEditorField = (field, value) => {
    if (editingId) {
      setDraft((current) => ({ ...current, [field]: value }));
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
    setItems((previous) => previous.map((current) => (
      current.id === item.id
        ? { ...current, completed: !current.completed }
        : current
    )));
  };

  const remove = (item) => {
    if (disabled && selectedIds.includes(item.id)) return;
    if (!globalThis.confirm?.(`Excluir a atividade "${item.title}"?`)) return;
    if (selectedIds.includes(item.id)) {
      setSelectedIds((current) => current.filter((selectedId) => selectedId !== item.id));
    }
    setItems((previous) => previous.filter((current) => current.id !== item.id));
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
      </div>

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

      <FilterBar
        filters={filters}
        query={query}
        setFilter={setFilter}
        reset={reset}
        activeCount={activeCount}
        visibleCount={visible.length}
      />
      <span className="nexo-filter-results-live" aria-live="polite">
        {visible.length} {visible.length === 1 ? 'tarefa encontrada' : 'tarefas encontradas'}
      </span>

      {error && <p role="alert">{error}</p>}

      {visible.length === 0 ? (
        <p className="nexo-planner-muted" hidden>Nenhuma atividade corresponde aos filtros deste período.</p>
      ) : (
        <>
        <div className="nexo-planner-items">
          {visible.map((item) => {
            const progress = planTimeMetrics(item, sessions);
            const isSelected = selectedIds.includes(item.id);
            const isLinkedActive = disabled && isSelected;
            const isExpanded = expandedItemId === item.id;
            const status = item.completed
              ? 'Concluída'
              : item.date < localDate() ? 'Atrasada' : 'Pendente';

            return (
              <article
                className={`nexo-planner-item${item.completed ? ' is-completed' : ''}${isSelected ? ' is-selected' : ''}${isExpanded ? ' is-expanded' : ''}`}
                key={item.id}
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
                      {isExpanded && (
                        <div className="nexo-planner-item-meta">
                          <span>
                            {formatDate(item.date)}
                            {' • '}
                            <b className={`nexo-planner-priority is-${item.priority}`}>{priorityLabel(item.priority).toLowerCase()}</b>
                            {' • '}
                            {Math.floor(progress.recordedSeconds / 60)}min/{item.targetMinutes}min
                            {!progress.reached && ` · faltam ${Math.ceil(progress.remainingSeconds / 60)}min`}
                          </span>
                        </div>
                      )}
                      <span className={`nexo-planner-status${item.completed ? ' is-completed' : ''}`}>{status}</span>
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
                    {isExpanded && (
                      <>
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

      <TaskEditorDrawer
        open={editorOpen}
        editingId={editingId}
        editorValues={editorValues}
        error={error}
        onClose={closeEditor}
        onSubmit={editingId ? saveEdit : add}
        onFieldChange={updateEditorField}
        priorities={priorities}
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
