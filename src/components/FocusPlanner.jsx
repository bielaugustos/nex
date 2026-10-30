import React, { useState } from 'react';
import {
  ArrowDown, ArrowDownRight, ArrowUp, CalendarBlank, CaretDown, Check, CheckSquare, Clock,
  Info, MagnifyingGlass, Microphone, PencilSimple, Target, Trash,
} from '@phosphor-icons/react';
import WaveDivider from './WaveDivider.jsx';
import Modal from './Modal.jsx';
import TaskEditorDrawer from './TaskEditorDrawer.jsx';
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
  const [notes, setNotes] = useState('');
  const [targetMinutes, setTargetMinutes] = useState(25);
  const [priority, setPriority] = useState('media');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [sortBy, setSortBy] = useState('priority');
  const [sortDirection, setSortDirection] = useState('asc');
  const [searchTerm, setSearchTerm] = useState('');
  const [timeFilter, setTimeFilter] = useState(20);
  const [editingId, setEditingId] = useState(null);
  const [draft, setDraft] = useState(null);
  const [error, setError] = useState('');
  const [expanded] = useState(true);
  const [filtersExpanded, setFiltersExpanded] = useState(false);
  const [filtersRevealed, setFiltersRevealed] = useState(false);
  const [priorityMenu, setPriorityMenu] = useState(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [detailsId, setDetailsId] = useState(null);
  const plannerRef = React.useRef(null);
  const plannerCreateRef = React.useRef(null);

  React.useEffect(() => {
    const revealFiltersAfterScroll = (event) => {
      if (event.deltaY <= 0 || filtersRevealed) return;
      const createButton = plannerCreateRef.current;
      if (createButton && createButton.getBoundingClientRect().bottom <= window.innerHeight + 20) {
        setFiltersRevealed(true);
      }
    };

    window.addEventListener('wheel', revealFiltersAfterScroll, { passive: true });
    return () => window.removeEventListener('wheel', revealFiltersAfterScroll);
  }, [filtersRevealed]);
  const days = view === 'week' ? weekDates(date) : [date];
  const periodItems = items.filter((item) => days.includes(item.date));
  const pendingPeriodItems = periodItems.filter((item) => !item.completed);
  const summary = summarizePlan(periodItems, sessions);
  const timeGoals = summarizeTimeGoals(periodItems, sessions);
  const pendingTimeGoals = summarizeTimeGoals(pendingPeriodItems, sessions);
  const quickItems = filterAndSortPlan(periodItems.filter((item) => !item.completed), {
    status: 'all', priority: 'all', sortBy: 'priority',
  });
  const query = searchTerm.trim().toLowerCase();
  const filteredPeriodItems = periodItems.filter((item) => (
    (!query || item.title.toLowerCase().includes(query) || (item.notes || '').toLowerCase().includes(query))
    && item.targetMinutes >= timeFilter
  ));
  const sortedVisible = filterAndSortPlan(filteredPeriodItems, {
    status: statusFilter,
    priority: priorityFilter,
    sortBy,
  });
  const visible = sortDirection === 'asc' ? sortedVisible : [...sortedVisible].reverse();
  const priorityLabel = (value) => priorities.find(([key]) => key === value)?.[1] || 'Média';

  const add = (event) => {
    event.preventDefault();
    try {
      const item = createPlanItem({
        title, notes, date, targetMinutes, priority,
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
    : { title, notes, date, targetMinutes, priority };
  const updateEditorField = (field, value) => {
    if (editingId) {
      setDraft((current) => ({ ...current, [field]: value }));
      return;
    }
    if (field === 'title') setTitle(value);
    if (field === 'notes') setNotes(value);
    if (field === 'date') setDate(value);
    if (field === 'targetMinutes') setTargetMinutes(value);
    if (field === 'priority') setPriority(value);
  };

  const adjustEditorDuration = (amount) => {
    const current = Number(editorValues.targetMinutes) || 25;
    const next = Math.min(480, Math.max(1, current + amount));
    updateEditorField('targetMinutes', next);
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

  return (
    <section
      ref={plannerRef}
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
                    <Target size={18} weight={selectedId === item.id ? 'fill' : 'regular'} aria-hidden="true" />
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

      <div ref={plannerCreateRef} className="nexo-planner-create" aria-label="Criar tarefa">
        <ArrowDownRight size={22} aria-hidden="true" />
        <button
          type="button"
          className="primary start"
          onClick={openCreate}
        >
          nova tarefa
        </button>
      </div>

      <section className={`nexo-planner-filter-section${filtersRevealed ? ' is-scroll-revealed' : ''}${filtersExpanded ? ' is-expanded' : ''}`} aria-label="Filtros do planejamento">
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
          <label className="nexo-planner-search">
            <MagnifyingGlass size={19} aria-hidden="true" />
            <input
              type="search"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="digite ou fale para buscar algo..."
              aria-label="Buscar tarefas"
            />
            <Microphone size={18} aria-hidden="true" />
            <kbd>⌘ K</kbd>
          </label>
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
          <div className="nexo-planner-filter-shortcuts">
            <button type="button" className={sortBy === 'title' ? 'is-active' : ''} onClick={() => setSortBy('title')}>nome</button>
            <button
              type="button"
              className="nexo-planner-sort-direction"
              onClick={() => setSortDirection((current) => (current === 'asc' ? 'desc' : 'asc'))}
              aria-label="Alternar ordem"
            >
              {sortDirection === 'asc' ? <ArrowDown size={17} /> : <ArrowUp size={17} />}
            </button>
            <label className="nexo-planner-completed-filter">
              <input
                type="checkbox"
                checked={statusFilter === 'completed'}
                onChange={(event) => setStatusFilter(event.target.checked ? 'completed' : 'all')}
              />
              <CheckSquare size={17} aria-hidden="true" />
              concluídos
            </label>
            <label className="nexo-planner-time-filter">
              tempo
              <span>{timeFilter}min</span>
              <button type="button" onClick={() => setTimeFilter((current) => Math.max(0, current - 5))} aria-label="Reduzir tempo">−</button>
              <button type="button" onClick={() => setTimeFilter((current) => Math.min(480, current + 5))} aria-label="Aumentar tempo">+</button>
            </label>
            <div className="nexo-planner-priority-filter" aria-label="Filtrar por prioridade">
              <span>prioridade</span>
              <button type="button" className={priorityFilter === 'all' ? 'is-active' : ''} onClick={() => setPriorityFilter('all')}>todas</button>
              {priorities.map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  className={`${priorityFilter === value ? 'is-active ' : ''}is-${value}`}
                  onClick={() => setPriorityFilter(priorityFilter === value ? 'all' : value)}
                >
                  {label.toLowerCase()}
                </button>
              ))}
            </div>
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
        <>
        <WaveDivider color="#8a8a8e" waves={18} amplitude={9} strokeWidth={2} />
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
                      <strong className={item.completed ? 'is-completed' : ''}>{item.title}</strong>
                      <div className="nexo-planner-item-meta">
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
                        <span>
                          {formatDate(item.date)}
                          {' · '}
                          <b className={`nexo-planner-priority is-${item.priority}`}>{priorityLabel(item.priority).toLowerCase()}</b>
                        </span>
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
                    <small className="nexo-planner-item-time">
                      {Math.floor(progress.recordedSeconds / 60)}min/{item.targetMinutes}min
                      {!progress.reached && ` · faltam ${Math.ceil(progress.remainingSeconds / 60)}min`}
                    </small>
                    <p className="nexo-planner-item-notes">{item.notes || 'Sem notas adicionadas.'}</p>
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
                        aria-label={`Editar ${item.title}`}
                        title="Editar"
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
              </article>
            );
          })}
        </div>
        <WaveDivider
          className="nexo-planner-list-divider"
          color="#FF701F"
          waves={18}
          amplitude={9}
          strokeWidth={2}
        />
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
        onAdjustDuration={adjustEditorDuration}
        priorities={priorities}
      />

      <Modal
        open={Boolean(detailsItem)}
        title={detailsItem ? `Informações de ${detailsItem.title}` : 'Informações da tarefa'}
        onClose={() => setDetailsId(null)}
        closeIcon="arrow-down"
        variant="drawer"
        className="nexo-task-details-modal"
      >
        {detailsItem && (() => {
          const detailsProgress = planTimeMetrics(detailsItem, sessions);
          return (
            <div className="nexo-task-details">
              <div className="nexo-task-details-heading">
                <span className="nexo-task-details-check">{detailsItem.completed ? 'Concluída' : 'Pendente'}</span>
                <h2>{detailsItem.title}</h2>
              </div>
              <p className="nexo-task-details-notes">{detailsItem.notes || 'Sem notas adicionadas.'}</p>
              <dl className="nexo-task-details-grid">
                <div><dt><CalendarBlank size={14} /> Criada em</dt><dd>{formatCreatedAt(detailsItem.createdAt)}</dd></div>
                <div><dt>Data da tarefa</dt><dd>{formatDate(detailsItem.date)}</dd></div>
                <div><dt>Prioridade</dt><dd>{priorityLabel(detailsItem.priority)}</dd></div>
                <div><dt><Clock size={14} /> Duração</dt><dd>{detailsItem.targetMinutes} min</dd></div>
                <div><dt>Tempo concluído</dt><dd>{formatDuration(detailsProgress.recordedSeconds)}</dd></div>
                <div><dt>Progresso</dt><dd>{detailsProgress.percent}%</dd></div>
              </dl>
              <div className="nexo-task-details-progress">
                <span style={{ width: `${detailsProgress.percent}%` }} />
              </div>
              <div className="nexo-task-details-actions">
                <button type="button" className="secondary" onClick={() => edit(detailsItem)}>
                  <PencilSimple size={15} /> Editar
                </button>
                <button type="button" className="secondary" onClick={() => setDetailsId(null)}>
                  Fechar
                </button>
              </div>
            </div>
          );
        })()}
      </Modal>
    </section>
  );
}
