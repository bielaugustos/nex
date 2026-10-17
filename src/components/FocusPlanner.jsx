import React, { useState } from 'react';
import {
  ArrowCounterClockwise, CaretDown, Check, PencilSimple, Plus, Target, Trash, X,
} from '@phosphor-icons/react';
import {
  createPlanItem, filterAndSortPlan, localDate, planTimeMetrics, summarizePlan,
  summarizeTimeGoals, weekDates,
} from '../models/plan.js';

const priorities = [['alta', 'Alta'], ['media', 'Média'], ['baixa', 'Baixa']];

export default function FocusPlanner({
  items, setItems, sessions, selectedId, setSelectedId, disabled,
}) {
  const [date, setDate] = useState(localDate());
  const [view, setView] = useState('day');
  const [title, setTitle] = useState('');
  const [targetMinutes, setTargetMinutes] = useState(25);
  const [priority, setPriority] = useState('media');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [sortBy, setSortBy] = useState('priority');
  const [editingId, setEditingId] = useState(null);
  const [draft, setDraft] = useState(null);
  const [error, setError] = useState('');
  const [expanded, setExpanded] = useState(false);
  const plannerRef = React.useRef(null);
  const days = view === 'week' ? weekDates(date) : [date];
  const periodItems = items.filter((item) => days.includes(item.date));
  const summary = summarizePlan(periodItems, sessions);
  const timeGoals = summarizeTimeGoals(periodItems, sessions);
  const visible = filterAndSortPlan(periodItems, {
    status: statusFilter,
    priority: priorityFilter,
    sortBy,
  });

  const add = (event) => {
    event.preventDefault();
    try {
      const item = createPlanItem({
        title, date, targetMinutes, priority,
      });
      setItems((previous) => [...previous, item]);
      setTitle('');
      setError('');
    } catch (caughtError) {
      setError(caughtError.message);
    }
  };

  const edit = (item) => {
    setEditingId(item.id);
    setDraft({
      title: item.title,
      date: item.date,
      targetMinutes: item.targetMinutes,
      priority: item.priority,
    });
    setError('');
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
    } catch (caughtError) {
      setError(caughtError.message);
    }
  };

  const cancelEdit = () => {
    setEditingId(null);
    setDraft(null);
    setError('');
  };

  const toggleSelection = (id) => {
    setSelectedId(selectedId === id ? null : id);
  };

  const toggleCompleted = (item) => {
    setItems((previous) => previous.map((current) => (
      current.id === item.id
        ? { ...current, completed: !current.completed }
        : current
    )));
  };

  const remove = (item) => {
    if (disabled && selectedId === item.id) return;
    if (!globalThis.confirm?.(`Excluir a atividade "${item.title}"?`)) return;
    if (selectedId === item.id) setSelectedId(null);
    setItems((previous) => previous.filter((current) => current.id !== item.id));
  };

  const toggleExpanded = () => {
    setExpanded((visible) => !visible);
    requestAnimationFrame(() => {
      plannerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  return (
    <section
      ref={plannerRef}
      className={`nexo-planner${expanded ? '' : ' is-collapsed'}`}
      aria-label="Planejamento diário e semanal"
    >
      <div className="nexo-planner-heading">
        <h2>Planejamento</h2>
        <span>{periodItems.length} atividade(s)</span>
        <button
          type="button"
          className="nexo-planner-toggle"
          aria-label={expanded ? 'Recolher planejamento' : 'Expandir planejamento'}
          aria-expanded={expanded}
          onClick={toggleExpanded}
        >
          <CaretDown size={17} weight="bold" />
        </button>
      </div>

      <div className="nexo-planner-summary" aria-label="Resumo do planejamento">
        <span><strong>{summary.pending}</strong> pendentes</span>
        <span><strong>{summary.completed}</strong> concluídas</span>
        <span><strong>{summary.overdue}</strong> atrasadas</span>
        <span><strong>{summary.recordedMinutes}</strong> min registrados</span>
      </div>

      <div className="nexo-planner-time-summary" aria-label="Metas de tempo do período">
        <span><strong>{Math.floor(timeGoals.plannedSeconds / 60)}</strong> min planejados</span>
        <span><strong>{Math.floor(timeGoals.recordedSeconds / 60)}</strong> min realizados</span>
        <span><strong>{Math.ceil(timeGoals.remainingSeconds / 60)}</strong> min restantes</span>
        <span><strong>{timeGoals.reachedCount}/{timeGoals.totalCount}</strong> metas atingidas</span>
      </div>
      <p className="nexo-planner-muted">
        O progresso usa apenas sessões registradas. Atingir a meta de tempo não conclui a atividade automaticamente.
      </p>

      <div className="nexo-planner-filters">
        <button
          type="button"
          className={view === 'day' ? 'primary' : 'secondary'}
          onClick={() => setView('day')}
        >
          Dia
        </button>
        <button
          type="button"
          className={view === 'week' ? 'primary' : 'secondary'}
          onClick={() => setView('week')}
        >
          Semana
        </button>
        <input
          aria-label="Data de referência"
          type="date"
          value={date}
          onChange={(event) => setDate(event.target.value)}
        />
      </div>

      <form className="nexo-planner-form" onSubmit={add}>
        <input
          aria-label="Nova atividade"
          placeholder="O que pretende realizar?"
          maxLength="120"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          required
        />
        <div className="nexo-planner-fields">
          <label>
            Meta (min)
            <input
              type="number"
              min="1"
              max="480"
              step="1"
              value={targetMinutes}
              onChange={(event) => setTargetMinutes(event.target.value)}
              required
            />
          </label>
          <label className="nexo-planner-select-label">
            Prioridade
            <select
              value={priority}
              onChange={(event) => setPriority(event.target.value)}
              aria-label="Prioridade da atividade"
            >
              {priorities.map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </label>
          <button className="mode-action-button" type="submit">
            <Plus size={16} aria-hidden="true" />
            Adicionar
          </button>
        </div>
      </form>

      <div className="nexo-planner-management" aria-label="Filtrar e ordenar atividades">
        <label>
          Situação
          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
            <option value="all">Todas</option>
            <option value="pending">Pendentes</option>
            <option value="completed">Concluídas</option>
            <option value="overdue">Atrasadas</option>
          </select>
        </label>
        <label>
          Prioridade
          <select value={priorityFilter} onChange={(event) => setPriorityFilter(event.target.value)}>
            <option value="all">Todas</option>
            {priorities.map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </label>
        <label>
          Ordenar
          <select value={sortBy} onChange={(event) => setSortBy(event.target.value)}>
            <option value="priority">Prioridade</option>
            <option value="date">Data</option>
            <option value="title">Título</option>
          </select>
        </label>
      </div>

      {error && <p role="alert">{error}</p>}

      {visible.length === 0 ? (
        <p className="nexo-planner-muted">Nenhuma atividade corresponde aos filtros deste período.</p>
      ) : (
        <div className="nexo-planner-items">
          {visible.map((item) => {
            const progress = planTimeMetrics(item, sessions);
            const isSelected = selectedId === item.id;
            const isLinkedActive = disabled && isSelected;
            const status = item.completed
              ? 'Concluída'
              : item.date < localDate() ? 'Atrasada' : 'Pendente';

            return (
              <article className="nexo-planner-item" key={item.id}>
                {editingId === item.id && draft ? (
                  <form className="nexo-planner-edit" onSubmit={saveEdit}>
                    <label>
                      Título
                      <input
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
                    <label className="nexo-planner-select-label">
                      Prioridade
                      <select
                        aria-label="Editar prioridade"
                        value={draft.priority}
                        onChange={(event) => setDraft((current) => ({
                          ...current, priority: event.target.value,
                        }))}
                      >
                        {priorities.map(([value, label]) => (
                          <option key={value} value={value}>{label}</option>
                        ))}
                      </select>
                    </label>
                    <div className="nexo-planner-actions">
                      <button className="mode-action-button" type="submit">
                        <Check size={16} aria-hidden="true" />
                        Salvar
                      </button>
                      <button className="nexo-planner-icon-button" type="button" onClick={cancelEdit}>
                        <X size={17} aria-hidden="true" />
                        <span className="sr-only">Cancelar</span>
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    <div className="nexo-planner-item-top">
                      <strong>{item.title}</strong>
                      <span>{item.date} · {item.priority}</span>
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
                    <small>
                      {Math.floor(progress.recordedSeconds / 60)} / {item.targetMinutes} min ·{' '}
                      {progress.reached
                        ? `Meta atingida${progress.extraSeconds ? ` (+${Math.floor(progress.extraSeconds / 60)} min)` : ''}`
                        : `Faltam ${Math.ceil(progress.remainingSeconds / 60)} min`} · {status}
                    </small>
                    <div className="nexo-planner-actions">
                      <button
                        type="button"
                        className={`nexo-planner-icon-button mode mode-action-button has-label${isSelected ? ' selected active' : ''}`}
                        disabled={disabled || item.completed}
                        onClick={() => toggleSelection(item.id)}
                        aria-label={isSelected ? `Desvincular ${item.title} do próximo foco` : `Usar ${item.title} no próximo foco`}
                        title={isSelected ? 'Desvincular do próximo foco' : 'Usar no próximo foco'}
                        data-tooltip={isSelected ? 'Desvincular do próximo foco' : 'Usar no próximo foco'}
                      >
                        <Target size={22} weight={isSelected ? 'fill' : 'regular'} aria-hidden="true" />
                        <span>{isSelected ? 'Desvincular' : 'Vincular foco'}</span>
                      </button>
                      <button
                        type="button"
                        className={`nexo-planner-icon-button mode mode-action-button mode-light has-label nexo-planner-complete-button${item.completed ? ' active' : ''}`}
                        disabled={isLinkedActive}
                        onClick={() => toggleCompleted(item)}
                        aria-label={`${item.completed ? 'Reabrir' : 'Concluir'} ${item.title}`}
                        title={item.completed ? 'Reabrir atividade' : 'Concluir atividade'}
                      >
                        {item.completed
                          ? <ArrowCounterClockwise size={17} aria-hidden="true" />
                          : <Check size={17} aria-hidden="true" />}
                        <span>{item.completed ? 'Reabrir' : 'Concluir'}</span>
                      </button>
                      <div className="entry-actions nexo-planner-entry-actions">
                        <button
                          className="entry-action-edit"
                          type="button"
                          disabled={isLinkedActive}
                          onClick={() => edit(item)}
                          aria-label={`Editar ${item.title}`}
                          title={isLinkedActive ? 'Finalize a sessão para editar' : 'Editar atividade'}
                        >
                          <PencilSimple size={17} aria-hidden="true" />
                          <span>Editar</span>
                        </button>
                        <button
                          className="entry-action-delete"
                          type="button"
                          disabled={isLinkedActive}
                          onClick={() => remove(item)}
                          aria-label={`Excluir ${item.title}`}
                          title={isLinkedActive ? 'Finalize a sessão para excluir' : 'Excluir atividade'}
                        >
                          <Trash size={17} aria-hidden="true" />
                          <span>Excluir</span>
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
