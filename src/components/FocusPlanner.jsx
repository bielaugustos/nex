import React, { useState } from 'react';
import {
  ArrowCounterClockwise, CaretDown, Check, DotsThreeVertical, PencilSimple, Plus, Target, Trash,
} from '@phosphor-icons/react';
import {
  createPlanItem, filterAndSortPlan, localDate, planTimeMetrics, summarizePlan,
  summarizeTimeGoals, weekDates,
} from '../models/plan.js';
import '../styles/focusPlanner.css';

const priorities = [['alta', 'Alta'], ['media', 'Média'], ['baixa', 'Baixa']];

function PlannerSelect({ label, value, onChange, options, menuKey, openMenu, setOpenMenu }) {
  return (
    <label className="nexo-planner-filter-field">
      {label}
      <div className={`nexo-planner-select nexo-welcome-select${openMenu === menuKey ? ' is-open' : ''}`}>
        <button
          className="nexo-welcome-select-trigger"
          type="button"
          aria-haspopup="listbox"
          aria-expanded={openMenu === menuKey}
          onClick={() => setOpenMenu(openMenu === menuKey ? null : menuKey)}
        >
          {options.find(([key]) => key === value)?.[1] || options[0][1]}
          <span className="nexo-planner-select-icon" aria-hidden="true">
            <CaretDown size={15} />
          </span>
        </button>
        <div className={`nexo-welcome-select-menu${openMenu === menuKey ? ' is-visible' : ''}`} role="listbox">
          {options.map(([key, optionLabel]) => (
            <button
              key={key}
              type="button"
              role="option"
              aria-selected={value === key}
              className={value === key ? 'is-selected' : ''}
              onClick={() => {
                onChange(key);
                setOpenMenu(null);
              }}
            >
              {optionLabel}
            </button>
          ))}
        </div>
      </div>
    </label>
  );
}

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
  const [filtersExpanded, setFiltersExpanded] = useState(false);
  const [openMenuId, setOpenMenuId] = useState(null);
  const [priorityMenu, setPriorityMenu] = useState(null);
  const plannerRef = React.useRef(null);
  const days = view === 'week' ? weekDates(date) : [date];
  const periodItems = items.filter((item) => days.includes(item.date));
  const summary = summarizePlan(periodItems, sessions);
  const timeGoals = summarizeTimeGoals(periodItems, sessions);
  const quickItems = filterAndSortPlan(periodItems.filter((item) => !item.completed), {
    status: 'all', priority: 'all', sortBy: 'priority',
  });
  const visible = filterAndSortPlan(periodItems, {
    status: statusFilter,
    priority: priorityFilter,
    sortBy,
  });
  const priorityLabel = (value) => priorities.find(([key]) => key === value)?.[1] || 'Média';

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
        <div className="nexo-planner-heading-title">
          <h2>Planejamento</h2>
        </div>
        <button
          type="button"
          className="nexo-planner-toggle"
          aria-label={expanded ? 'Recolher planejamento' : 'Expandir planejamento'}
          aria-expanded={expanded}
          onClick={toggleExpanded}
        >
          <span aria-hidden="true" />
        </button>
      </div>

      <div className="nexo-planner-summary" aria-label="Resumo do planejamento">
        <span><strong>{summary.pending}</strong> pendentes</span>
        <span><strong>{summary.completed}</strong> concluídas</span>
        <span><strong>{Math.floor(timeGoals.plannedSeconds / 60)}</strong> min planejados</span>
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
                    disabled={disabled && selectedId === item.id}
                    onChange={() => toggleCompleted(item)}
                    aria-label={`Concluir ${item.title}`}
                  />
                  <div className="nexo-planner-quick-copy">
                    <span className="nexo-planner-quick-title">{item.title}</span>
                    <small>{item.targetMinutes} min · {item.priority}</small>
                  </div>
                  <button
                    type="button"
                    className={`nexo-planner-icon-button nexo-planner-primary-action nexo-planner-quick-link${selectedId === item.id ? ' selected active is-selected' : ''}`}
                    disabled={disabled || item.completed}
                    aria-label={selectedId === item.id ? `Desvincular ${item.title} do foco` : `Vincular ${item.title} ao foco`}
                    onClick={() => toggleSelection(item.id)}
                  >
                    <Target size={16} weight={selectedId === item.id ? 'fill' : 'regular'} aria-hidden="true" />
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

      <section className="nexo-planner-create" aria-labelledby="nexo-planner-create-title">
        <h3 id="nexo-planner-create-title">Nova atividade</h3>
        <form className="nexo-planner-form" onSubmit={add}>
          <label className="nexo-planner-main-label" htmlFor="nexo-new-plan-title">
            O que pretende realizar?
          </label>
          <input
            id="nexo-new-plan-title"
            className="nexo-welcome-neobrutalist-input"
            aria-label="O que pretende realizar?"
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
                className="nexo-welcome-neobrutalist-input"
                type="number"
                min="1"
                max="480"
                step="1"
                value={targetMinutes}
                onChange={(event) => setTargetMinutes(event.target.value)}
                required
              />
            </label>
            <label className="nexo-planner-priority-field">
              Prioridade
              <div className={`nexo-planner-select nexo-welcome-select${priorityMenu === 'create' ? ' is-open' : ''}`}>
                <button
                  className="nexo-welcome-select-trigger"
                  type="button"
                  aria-haspopup="listbox"
                  aria-expanded={priorityMenu === 'create'}
                  onClick={() => setPriorityMenu(priorityMenu === 'create' ? null : 'create')}
                >
                  {priorityLabel(priority)}
                  <span className="nexo-planner-select-icon" aria-hidden="true">
                    <CaretDown size={15} weight="bold" />
                  </span>
                </button>
                <div className={`nexo-welcome-select-menu${priorityMenu === 'create' ? ' is-visible' : ''}`} role="listbox">
                  {priorities.map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      role="option"
                      aria-selected={priority === value}
                      className={priority === value ? 'is-selected' : ''}
                      onClick={() => {
                        setPriority(value);
                        setPriorityMenu(null);
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </label>
            <button className="primary nexo-welcome-neobrutalist-button" type="submit">
              Adicionar
              <span className="nexo-welcome-neobrutalist-icon nexo-welcome-neobrutalist-icon-small">
                <Plus size={11} aria-hidden="true" />
              </span>
            </button>
          </div>
        </form>
      </section>

      <section className={`nexo-planner-filter-section${filtersExpanded ? ' is-expanded' : ''}`} aria-label="Filtros do planejamento">
        <div className="nexo-planner-section-heading">
          <h3>Filtros</h3>
          <button
            type="button"
            className="nexo-planner-filter-toggle"
            aria-label={filtersExpanded ? 'Recolher filtros' : 'Expandir filtros'}
            aria-expanded={filtersExpanded}
            onClick={() => setFiltersExpanded((visibleFilters) => !visibleFilters)}
          >
            <CaretDown size={15} weight="bold" />
          </button>
        </div>
        <div className="nexo-planner-filter-content">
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
          <div className="nexo-planner-management">
            <PlannerSelect
              label="Situação"
              value={statusFilter}
              onChange={setStatusFilter}
              menuKey="status"
              openMenu={priorityMenu}
              setOpenMenu={setPriorityMenu}
              options={[
                ['all', 'Todas'],
                ['pending', 'Pendentes'],
                ['completed', 'Concluídas'],
                ['overdue', 'Atrasadas'],
              ]}
            />
            <PlannerSelect
              label="Prioridade"
              value={priorityFilter}
              onChange={setPriorityFilter}
              menuKey="filter-priority"
              openMenu={priorityMenu}
              setOpenMenu={setPriorityMenu}
              options={[['all', 'Todas'], ...priorities]}
            />
            <PlannerSelect
              label="Ordenar"
              value={sortBy}
              onChange={setSortBy}
              menuKey="sort"
              openMenu={priorityMenu}
              setOpenMenu={setPriorityMenu}
              options={[
                ['priority', 'Prioridade'],
                ['date', 'Data'],
                ['title', 'Título'],
              ]}
            />
          </div>
        </div>
      </section>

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
                      <div>
                        <strong>{item.title}</strong>
                        <span>{item.date} · {item.priority}</span>
                      </div>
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
                    <small>
                      {Math.floor(progress.recordedSeconds / 60)} / {item.targetMinutes} min ·{' '}
                      {progress.reached
                        ? `Meta atingida${progress.extraSeconds ? ` (+${Math.floor(progress.extraSeconds / 60)} min)` : ''}`
                        : `Faltam ${Math.ceil(progress.remainingSeconds / 60)} min`}
                    </small>
                    <div className="nexo-planner-actions">
                      <button
                        type="button"
                        className={`nexo-planner-icon-button nexo-planner-primary-action${isSelected ? ' selected active' : ''}`}
                        disabled={disabled || item.completed}
                        onClick={() => toggleSelection(item.id)}
                        aria-pressed={isSelected}
                        aria-label={isSelected ? `Fechar foco de ${item.title}` : `Abrir foco de ${item.title}`}
                        title={isSelected ? 'Fechar foco' : 'Abrir foco'}
                      >
                        <Target size={22} weight={isSelected ? 'fill' : 'regular'} aria-hidden="true" />
                        <span>{isSelected ? 'Foco aberto' : 'Abrir foco'}</span>
                      </button>
                      <button
                        type="button"
                        className={`nexo-planner-icon-button nexo-planner-complete-button${item.completed ? ' active' : ''}`}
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
                      <div className="nexo-planner-menu">
                        <button
                          className="nexo-planner-menu-toggle"
                          type="button"
                          aria-label={`Mais ações para ${item.title}`}
                          aria-expanded={openMenuId === item.id}
                          onClick={() => setOpenMenuId(openMenuId === item.id ? null : item.id)}
                        >
                          <DotsThreeVertical size={18} weight="bold" aria-hidden="true" />
                        </button>
                        {openMenuId === item.id && (
                          <div className="nexo-planner-menu-list">
                            <button
                              type="button"
                              disabled={isLinkedActive}
                              onClick={() => {
                                edit(item);
                                setOpenMenuId(null);
                              }}
                            >
                              <PencilSimple size={15} aria-hidden="true" />
                              Editar
                            </button>
                            <button
                              type="button"
                              disabled={isLinkedActive}
                              onClick={() => {
                                remove(item);
                                setOpenMenuId(null);
                              }}
                            >
                              <Trash size={15} aria-hidden="true" />
                              Excluir
                            </button>
                            {isSelected && (
                              <button
                                type="button"
                                disabled={isLinkedActive}
                                onClick={() => {
                                  toggleSelection(item.id);
                                  setOpenMenuId(null);
                                }}
                              >
                                <Target size={15} aria-hidden="true" />
                                Desvincular
                              </button>
                            )}
                          </div>
                        )}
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
