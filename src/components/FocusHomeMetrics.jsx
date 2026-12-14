import React, { useEffect, useState } from 'react';
import {
  BookOpen, DotsSixVertical, Flame, Gear, Info, LinkSimple, ListChecks, SlidersHorizontal, Target, Timer, Trash,
} from '@phosphor-icons/react';
import { personalAnalytics } from '../lib/personalAnalytics.js';
import { runLocalPipeline } from '../lib/localPipeline.js';
import { scopedStorage } from '../lib/accountStorage32_3_3.js';
import Modal from './Modal.jsx';
import { useStored } from '../hooks/useStored';
import { currentStreak, dailyBars, dailyBarActivity, hoursToday } from '../lib/analytics.js';
import {
  DEFAULT_DAILY_GOAL_MINUTES,
  MAX_DAILY_GOAL_MINUTES,
  MIN_DAILY_GOAL_MINUTES,
  formatFocusHours,
  goalProgress,
  normalizeDailyGoalMinutes,
} from '../lib/focusHome.js';
import { localDate, weekDates } from '../models/plan.js';

const WEEK_LABELS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const GOAL_STEP = 5;
const GOAL_PRESETS = [15, 25, 45, 60];
const QUICKSTART_STEPS = [
  { Icon: Timer, title: 'comece pela tab foco', text: 'escolha um foco, inicie o timer e registre a sessão ao terminar.' },
  { Icon: ListChecks, title: 'adicione atividades', text: 'crie tarefas e organize por prioridade, data ou repetição.' },
  { Icon: SlidersHorizontal, title: 'personalize seus focos', text: 'crie modos de foco e ajuste durações em ajustar focos.' },
  { Icon: LinkSimple, title: 'vincule tarefas', text: 'ligue tarefas aos seus focos para acompanhar o progresso da meta.' },
  { Icon: BookOpen, title: 'registre leituras', text: 'vincule livros às sessões e acompanhe o status de cada leitura.' },
];
const TASK_GROUPS = [
  { key: 'priority', label: 'alta', color: '#EF4444', match: (item) => item.priority === 'alta' },
  { key: 'recurring', label: 'recorrentes', color: '#3b82f6', match: (item) => Boolean(item.repeat) },
  { key: 'today', label: 'hoje', color: '#ffc52b', match: (item, today) => item.date === today },
  { key: 'other', label: 'outras', color: '#ff7015', match: () => true },
];

function formatLinkedTaskDate(date) {
  if (!date) return 'sem data';
  const formatted = new Date(`${date}T12:00:00`).toLocaleDateString('pt-BR', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
  }).replace('.', '');
  return date === localDate() ? `${formatted} · hoje` : formatted;
}

function formatDedicatedTime(seconds) {
  const totalSeconds = Math.max(0, Math.round(Number(seconds) || 0));
  const minutes = Math.floor(totalSeconds / 60);
  const remainingSeconds = totalSeconds % 60;
  return `${minutes} min ${String(remainingSeconds).padStart(2, '0')}s`;
}

function DailyFocusSummary({ goalMinutes, dedicatedSeconds, role, onDedicatedClick }) {
  return (
    <article
      className="focus-home-metric focus-home-metric-week focus-home-metric-time"
      role={role}
      aria-label={`Tempo de foco: ${formatDedicatedTime(dedicatedSeconds)} de ${goalMinutes} minutos`}
    >
      <Timer size={28} weight="fill" aria-hidden="true" />
      <div className="focus-home-metric-time-stat">
        <small>meta</small>
        <strong>{formatFocusHours(goalMinutes / 60)}</strong>
      </div>
      <div className="focus-home-metric-time-divider" aria-hidden="true" />
      <button
        type="button"
        className="focus-home-metric-time-stat focus-home-metric-time-stat-button"
        aria-label="Entender o foco dedicado e a meta de hoje"
        onClick={onDedicatedClick}
      >
        <small>foco dedicado <Info size={14} weight="bold" aria-hidden="true" /></small>
        <strong>{formatDedicatedTime(dedicatedSeconds)}</strong>
      </button>
    </article>
  );
}

export default function FocusHomeMetrics({
  sessions = [], planItems = [], setPlanItems, selectedPlanIds = [],
  setSelectedPlanIds, presentation = 'modal', onQuickstartContinue, quickstartRequired = false,
}) {
  const [analyticsOpen, setAnalyticsOpen] = useState(false);
  const [analyticsDays, setAnalyticsDays] = useState(7);
  const report = analyticsOpen ? personalAnalytics(sessions, planItems, localDate(), analyticsDays) : null;
  const [storedGoal, setStoredGoal] = useStored('focus-daily-goal', DEFAULT_DAILY_GOAL_MINUTES);
  const [goalConfirmed, setGoalConfirmed] = useStored('focus-daily-goal-confirmed', false);
  const [goalTouched, setGoalTouched] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [dedicatedHintOpen, setDedicatedHintOpen] = useState(false);
  const [weekHintOpen, setWeekHintOpen] = useState(false);
  const [guideRequired, setGuideRequired] = useState(quickstartRequired);
  const [presetMultiplier, setPresetMultiplier] = useState({ minutes: 0, count: 1 });
  const [progressView, setProgressView] = useStored('focus-progress-view', 'tasks');
  const [editing, setEditing] = useState(false);
  const [linkedTasksOpen, setLinkedTasksOpen] = useState(true);
  const [draggedLinkedTaskId, setDraggedLinkedTaskId] = useState(null);
  const [dropTargetLinkedTaskId, setDropTargetLinkedTaskId] = useState(null);
  const goalMinutes = normalizeDailyGoalMinutes(storedGoal);
  const goalHours = goalMinutes / 60;
  const today = React.useMemo(() => hoursToday(sessions), [sessions]);
  const progress = goalProgress(today, goalHours);
  const remainingMinutes = Math.max(0, Math.round(goalMinutes - today * 60));
  const streak = React.useMemo(() => currentStreak(sessions), [sessions]);
  const bars = React.useMemo(() => dailyBars(sessions, goalHours * 2), [sessions, goalHours]);
  const activity = React.useMemo(() => dailyBarActivity(sessions), [sessions]);
  const todayIndex = new Date().getDay();
  const taskGroups = React.useMemo(() => {
    let remaining = (Array.isArray(planItems) ? planItems : [])
      .filter((item) => !item?.date || item.date === localDate());
    return TASK_GROUPS.map((group) => {
      const groupItems = remaining.filter((item) => group.match(item, localDate()));
      remaining = remaining.filter((item) => !groupItems.includes(item));
      return {
        ...group,
        items: groupItems,
        minutes: groupItems.reduce((total, item) => total + (Number(item.targetMinutes) || 0), 0),
      };
    });
  }, [planItems]);
  const linkedIds = React.useMemo(
    () => new Set(Array.isArray(selectedPlanIds) ? selectedPlanIds : []),
    [selectedPlanIds],
  );
  const linkedTaskGroup = React.useCallback((item) => (
    TASK_GROUPS.find((group) => group.match(item, localDate())) || TASK_GROUPS[TASK_GROUPS.length - 1]
  ), []);
  const sessionSecondsFor = React.useCallback((id) => sessions
    .filter((session) => session.planItemId === id)
    .reduce((total, session) => total + (
      Number.isFinite(Number(session.actualSeconds))
        ? Number(session.actualSeconds)
        : Number(session.minutes || 0) * 60
    ), 0), [sessions]);
  const taskBars = React.useMemo(() => {
    const priority = taskGroups.find((group) => group.key === 'priority');
    const recurring = taskGroups.find((group) => group.key === 'recurring');
    const today = taskGroups.find((group) => group.key === 'today');
    const other = taskGroups.find((group) => group.key === 'other');
    const summaries = [
      priority,
      recurring,
      today && {
        ...today,
        items: [...today.items, ...(other?.items || [])],
      },
    ];
    return summaries.filter((group) => group?.items.length).map((group) => {
      const completed = group.items.filter((item) => item.completed).length;
      return {
        key: group.key,
        label: group.label,
        color: group.color,
        progress: group.items.length ? Math.round((completed / group.items.length) * 100) : 0,
        durationLabel: `${completed}/${group.items.length}`,
        chipClass: `focus-home-${group.key}-chip`,
      };
    });
  }, [taskGroups]);
  const durationBars = React.useMemo(() => (Array.isArray(planItems) ? planItems : [])
    .filter((item) => linkedIds.has(item.id) && Number(item.targetMinutes) > 0)
    .map((item) => {
      const targetMinutes = Number(item.targetMinutes);
      const actualMinutes = sessionSecondsFor(item.id) / 60;
      const group = linkedTaskGroup(item);
      return {
        key: `${group.key}-${item.id}`,
        item,
        label: item.title,
        color: group.color,
        progress: Math.min(100, Math.round((actualMinutes / targetMinutes) * 100)),
        durationLabel: `${Math.round(actualMinutes)} / ${targetMinutes} min`,
        chipClass: `focus-home-${group.key}-chip`,
      };
    }), [linkedIds, linkedTaskGroup, planItems, sessionSecondsFor]);
  const weekTaskDates = React.useMemo(() => new Set(weekDates(localDate())), []);
  const weeklyTasks = (Array.isArray(planItems) ? planItems : []).filter((item) => (
    item?.date && weekTaskDates.has(item.date)
  ));
  const completedTasks = weeklyTasks.filter((item) => item.completed).length;
  const totalTasks = weeklyTasks.length;
  const totalGoalActualSeconds = Math.max(0, Math.round(today * 3600));
  const totalGoalActualMinutes = Math.floor(totalGoalActualSeconds / 60);
  const activeWeekDays = activity.filter(Boolean).length;
  const visibleBars = progressView === 'duration' ? durationBars : taskBars;
  const totalProgress = progressView === 'duration'
    ? (goalMinutes ? Math.min(100, Math.round((totalGoalActualMinutes / goalMinutes) * 100)) : 0)
    : (totalTasks ? Math.round((completedTasks / totalTasks) * 100) : 0);
  const totalLabel = progressView === 'duration'
    ? `${totalGoalActualMinutes} / ${goalMinutes} min`
    : `${completedTasks} / ${totalTasks}`;
  const activeProgressView = progressView === 'duration' ? 'duration' : 'tasks';
  const changeProgressView = (value) => setProgressView(value);
  const goalRequired = goalConfirmed !== true;
  useEffect(() => {
    if (goalRequired) setEditing(true);
  }, [goalRequired]);
  useEffect(() => {
    if (!quickstartRequired || goalConfirmed !== true) return;
    setGuideRequired(true);
    setGuideOpen(true);
  }, [quickstartRequired, goalConfirmed]);
  const changeGoal = (delta) => {
    setGoalTouched(true);
    setPresetMultiplier({ minutes: 0, count: 1 });
    setStoredGoal(normalizeDailyGoalMinutes(goalMinutes + delta));
  };
  const selectPreset = (minutes) => {
    setGoalTouched(true);
    const repeated = presetMultiplier.minutes === minutes && goalMinutes === minutes * presetMultiplier.count;
    const nextCount = repeated && minutes * (presetMultiplier.count + 1) <= MAX_DAILY_GOAL_MINUTES ? presetMultiplier.count + 1 : 1;
    setPresetMultiplier({ minutes, count: nextCount });
    setStoredGoal(normalizeDailyGoalMinutes(minutes * nextCount));
  };
  const finishGoal = () => {
    if (goalRequired) {
      setGuideRequired(true);
      setGuideOpen(true);
    }
    setGoalConfirmed(true);
    setEditing(false);
  };
  const reorderLinkedTasks = (sourceId, targetId) => {
    if (!sourceId || !targetId || sourceId === targetId || typeof setPlanItems !== 'function') return;
    setPlanItems((previous) => {
      const sourceIndex = previous.findIndex((item) => item.id === sourceId);
      const targetIndex = previous.findIndex((item) => item.id === targetId);
      if (sourceIndex < 0 || targetIndex < 0) return previous;
      const next = [...previous];
      const [moved] = next.splice(sourceIndex, 1);
      next.splice(next.findIndex((item) => item.id === targetId), 0, moved);
      return next;
    });
  };
  const unlinkTask = (id) => {
    setSelectedPlanIds?.((current) => current.filter((selectedId) => selectedId !== id));
  };
  const removeTask = (id) => {
    if (!globalThis.confirm?.('Excluir esta tarefa?')) return;
    setPlanItems?.((previous) => previous.filter((item) => item.id !== id));
    unlinkTask(id);
  };
  return (
    <section className="focus-home-metrics" aria-label="Métricas de hoje">
      <div className="focus-home-carousel" role="list" tabIndex={0} aria-label="Métricas de foco, role para o lado">
        <div className="focus-home-goal-group" role="listitem">
          <div
            className="focus-home-metric focus-home-metric-goal"
          >
            <div className="focus-home-metric-goal-content">
              <span className="focus-home-goal-view-switch" role="group" aria-label="Visualização do progresso">
                {['tasks', 'duration'].map((value) => (
                  <button
                    key={value}
                    type="button"
                    className={activeProgressView === value ? 'is-selected' : ''}
                    aria-pressed={activeProgressView === value}
                    onClick={(event) => {
                      event.stopPropagation();
                      changeProgressView(value);
                    }}
                  >
                    {value === 'tasks' ? 'tarefas' : 'duração'}
                  </button>
                ))}
              </span>
              <span className="focus-home-goal-bars" role="img" aria-label={`Progresso por ${activeProgressView === 'duration' ? 'duração' : 'tarefas'}`}>
                {visibleBars.map((bar) => (
                  <span className="focus-home-goal-bar-row" key={bar.key}>
                    <span className={`focus-home-task-chip ${bar.chipClass}`} title={bar.label}>
                      {bar.label}
                    </span>
                    <span className="focus-home-goal-bar">
                      <i
                        title={`${bar.label}: ${bar.durationLabel}`}
                        style={{ width: `${bar.progress}%`, background: bar.color }}
                      />
                    </span>
                    <span className="focus-home-goal-bar-duration">{bar.durationLabel}</span>
                  </span>
                ))}
                <span className="focus-home-goal-bar-row focus-home-goal-total-row">
                  <span className="focus-home-task-chip focus-home-other-chip">total</span>
                  <span className="focus-home-goal-bar">
                    <i
                      title={`total: ${totalLabel}`}
                      style={{ width: `${totalProgress}%`, background: '#ff7015' }}
                    />
                  </span>
                  <span className="focus-home-goal-bar-duration">{totalLabel}</span>
                </span>
              </span>
              {activeProgressView === 'duration' && durationBars.length === 0 && (
                <span className="focus-home-goal-empty">vincule uma tarefa com duração para acompanhar o foco</span>
              )}
              <span className="focus-home-goal-heading">
                <button
                  type="button"
                  className="focus-home-goal-edit"
                  aria-label={`Meta do dia: ${Math.round(progress * 100)}% de ${formatFocusHours(goalHours)}. Ajustar meta`}
                  onClick={() => setEditing(true)}
                >
                  <Gear size={16} weight="fill" aria-hidden="true" />
                </button>
                <small aria-live="polite">meta de hoje · {formatFocusHours(goalHours)}</small>
              </span>
              {activeProgressView === 'duration' && durationBars.length > 0 && (
                <div className="focus-home-linked-tasks" aria-label="Tarefas vinculadas com duração">
                  <button
                    type="button"
                    className="focus-home-linked-tasks-toggle"
                    aria-expanded={linkedTasksOpen}
                    onClick={() => setLinkedTasksOpen((value) => !value)}
                  >
                    vinculadas ({durationBars.length})
                  </button>
                  {linkedTasksOpen && (
                    <ul>
                      {durationBars.map((task) => (
                        <li
                          key={task.key}
                          className={[
                            draggedLinkedTaskId === task.item.id ? 'is-dragging' : '',
                            dropTargetLinkedTaskId === task.item.id ? 'is-drop-target' : '',
                          ].filter(Boolean).join(' ')}
                          onDragOver={(event) => {
                            if (!draggedLinkedTaskId || draggedLinkedTaskId === task.item.id) return;
                            event.preventDefault();
                            event.dataTransfer.dropEffect = 'move';
                            setDropTargetLinkedTaskId(task.item.id);
                          }}
                          onDragLeave={(event) => {
                            if (!event.currentTarget.contains(event.relatedTarget)) setDropTargetLinkedTaskId(null);
                          }}
                          onDrop={(event) => {
                            event.preventDefault();
                            reorderLinkedTasks(draggedLinkedTaskId, task.item.id);
                            setDraggedLinkedTaskId(null);
                            setDropTargetLinkedTaskId(null);
                          }}
                        >
                          <span
                            className="focus-home-linked-task-handle"
                            draggable={typeof setPlanItems === 'function'}
                            role="button"
                            tabIndex={0}
                            aria-label={`Reordenar ${task.label}`}
                            onDragStart={(event) => {
                              setDraggedLinkedTaskId(task.item.id);
                              setDropTargetLinkedTaskId(null);
                              event.dataTransfer.effectAllowed = 'move';
                              event.dataTransfer.setData('text/plain', task.item.id);
                            }}
                            onDragEnd={() => {
                              setDraggedLinkedTaskId(null);
                              setDropTargetLinkedTaskId(null);
                            }}
                          >
                            <DotsSixVertical size={16} weight="bold" aria-hidden="true" />
                          </span>
                          <button
                            type="button"
                            className={`focus-home-linked-task-check${task.item.completed ? ' is-completed' : ''}`}
                            role="checkbox"
                            aria-checked={Boolean(task.item.completed)}
                            aria-label={`${task.item.completed ? 'Reabrir' : 'Concluir'} ${task.label}`}
                            disabled={typeof setPlanItems !== 'function'}
                            onClick={(event) => {
                              event.stopPropagation();
                              setPlanItems?.((previous) => previous.map((item) => (
                                item.id === task.item.id ? { ...item, completed: !item.completed } : item
                              )));
                            }}
                          >
                            {task.item.completed && <span aria-hidden="true" />}
                          </button>
                          <span className="focus-home-linked-task-content">
                            <strong className={task.item.completed ? 'is-completed' : ''}>{task.label}</strong>
                            <small>
                              {formatLinkedTaskDate(task.item.date)}
                              {' · '}
                              <b className={`is-${task.item.priority || 'baixa'}`}>
                                {task.item.priority || 'baixa'}
                              </b>
                            </small>
                          </span>
                          <span className="focus-home-linked-task-duration">{task.durationLabel}</span>
                          <div className="focus-home-linked-task-actions">
                            <button
                              type="button"
                              className={`focus-home-linked-task-action focus-home-linked-task-link${linkedIds.has(task.item.id) ? ' is-selected' : ''}`}
                              aria-label={`Desvincular ${task.label}`}
                              title="Desvincular atividade"
                              onClick={() => unlinkTask(task.item.id)}
                            >
                              <Target size={18} weight="fill" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              className="focus-home-linked-task-action is-danger"
                              aria-label={`Excluir ${task.label}`}
                              title="Excluir"
                              onClick={() => removeTask(task.item.id)}
                            >
                              <Trash size={18} aria-hidden="true" />
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
        <DailyFocusSummary
          goalMinutes={goalMinutes}
          dedicatedSeconds={totalGoalActualSeconds}
          role="listitem"
          onDedicatedClick={() => setDedicatedHintOpen(true)}
        />
        <div className="focus-home-goal-remaining-slot" role="listitem" aria-label={remainingMinutes > 0 ? `Faltam ${remainingMinutes} minutos para concluir a meta` : 'Meta concluída'}>
          {remainingMinutes > 0 ? `+ ${formatFocusHours(remainingMinutes / 60)} para concluir` : 'meta concluída'}
        </div>
        <article className="focus-home-metric focus-home-metric-streak" role="listitem" aria-label={`Sequência de ${streak} dias`}>
          <Flame size={28} weight="fill" aria-hidden="true" />
          <span>
            <small>{streak === 1 ? 'dia seguido' : 'dias seguidos'}</small>
            <strong>{streak}</strong>
          </span>
        </article>
        <article className="focus-home-metric focus-home-metric-week" role="listitem">
          <button
            type="button"
            className="focus-home-week-hint-trigger"
            aria-label="Entender como acompanhar o foco da semana"
            onClick={() => setWeekHintOpen(true)}
          >
            <small>esta semana <Info size={14} weight="bold" aria-hidden="true" /></small>
            <div className="focus-home-week-dots" aria-hidden="true">
              {bars.map((_, index) => (
                <i
                  key={WEEK_LABELS[index]}
                  className={`${activity[index] ? 'is-active' : ''}${index === todayIndex ? ' is-today' : ''}`}
                />
              ))}
            </div>
          </button>
        </article>
      </div>
      <button type="button" className="primary start nexo-welcome-start-button nexo-welcome-neobrutalist-button" onClick={() => setAnalyticsOpen(true)}>análise pessoal</button>
      <Modal open={analyticsOpen} title="análise pessoal" onClose={() => setAnalyticsOpen(false)} className="focus-home-goal-modal" closeIcon="caret">
        {report && <div className="focus-home-goal-editor">
          <div className="session-actions">{[7,30].map(days => <button key={days} type="button" aria-pressed={analyticsDays===days} className="primary nexo-welcome-start-button nexo-welcome-neobrutalist-button" onClick={() => setAnalyticsDays(days)}>{days} dias{analyticsDays===days?' ✓':''}</button>)}</div>
          <p>{report.daily[0].date} — {report.daily.at(-1).date}</p>
          <p><strong>{formatDedicatedTime(report.seconds)}</strong> · {report.count} sessões · {report.activeDays} dias ativos</p>
          <p>tarefas com data no período: {report.completed}/{report.planned} concluídas · {report.completion===null?'sem tarefas':report.completion+'%'}</p>
          <p>estado atual das tarefas, não histórico de conclusão.</p>
          <button type="button" className="primary nexo-welcome-start-button nexo-welcome-neobrutalist-button" onClick={() => {
            try {
              const result=runLocalPipeline(scopedStorage(),localDate(),analyticsDays);
              const url=URL.createObjectURL(new Blob([JSON.stringify(result)],{type:'application/json'}));
              const link=document.createElement('a');link.href=url;link.download='nexo-analytics-'+result.today+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
            } catch { window.alert('Não foi possível gerar o relatório local.'); }
          }}>exportar relatório analítico json</button>
          <h4>tempo por dia</h4>
          {report.daily.map(day => <div key={day.date}><small>{day.date.slice(5)} · {formatDedicatedTime(day.seconds)}</small><progress style={{width:'100%',accentColor:'#ff7015'}} aria-label={'Tempo em '+day.date} value={day.seconds} max={Math.max(1,...report.daily.map(d=>d.seconds))}/></div>)}
          <h4>tempo por categoria registrada</h4>
          {report.categories.map(category => <div key={category.name}><small>{category.name} · {formatDedicatedTime(category.seconds)}</small><progress style={{width:'100%',accentColor:'#ff7015'}} aria-label={category.name} value={category.seconds} max={Math.max(1,report.seconds)}/></div>)}
          {!report.count && <p>nenhuma sessão válida no período.</p>}
          {report.ignoredSessions>0 && <p>registros de sessão inválidos ignorados no conjunto: {report.ignoredSessions}</p>}
        </div>}
      </Modal>
      <Modal
        open={editing}
        title={goalRequired ? 'defina sua meta de hoje' : 'meta diária'}
        onClose={() => setEditing(false)}
        dismissible={!goalRequired}
        variant={presentation === 'drawer' ? 'drawer' : 'default'}
        className={`focus-home-goal-modal${goalRequired ? ' focus-home-goal-modal--required' : ''}`}
        closeIcon="caret"
      >
        <div className="focus-home-goal-editor">
          <p className="focus-home-goal-subtitle">
            {goalRequired ? 'defina quantos minutos de foco você quer fazer hoje para continuar' : 'mínimo recomendado para manter o hábito'}
          </p>
          <DailyFocusSummary
            goalMinutes={goalMinutes}
            dedicatedSeconds={totalGoalActualSeconds}
            onDedicatedClick={() => setDedicatedHintOpen(true)}
          />
          <div className="focus-home-goal-presets" aria-label="Metas rápidas">
            {GOAL_PRESETS.map((minutes) => {
              const count = presetMultiplier.minutes === minutes && goalMinutes === minutes * presetMultiplier.count ? presetMultiplier.count : 1;
              const selected = goalMinutes === minutes * count && (count > 1 || goalMinutes === minutes);
              return (
                <button
                  key={minutes}
                  type="button"
                  className={selected ? 'is-selected' : ''}
                  aria-pressed={selected}
                  aria-label={count > 1 ? `${minutes} min, ${count} vezes` : undefined}
                  onClick={() => selectPreset(minutes)}
                >
                  {minutes} min
                  {count > 1 && <span className="focus-home-goal-count" aria-hidden="true">{count}</span>}
                </button>
              );
            })}
          </div>
          <div className="focus-home-goal-controls">
            <button
              type="button"
              aria-label="Reduzir meta diária"
              disabled={goalMinutes <= MIN_DAILY_GOAL_MINUTES}
              onClick={() => changeGoal(-GOAL_STEP)}
            >
              −
            </button>
            <strong aria-live="polite">passo de 5 min</strong>
            <button
              type="button"
              aria-label="Aumentar meta diária"
              disabled={goalMinutes >= MAX_DAILY_GOAL_MINUTES}
              onClick={() => changeGoal(GOAL_STEP)}
            >
              +
            </button>
          </div>
          <button
            type="button"
            className="primary start nexo-welcome-start-button nexo-welcome-neobrutalist-button"
            disabled={goalRequired && !goalTouched}
            onClick={finishGoal}
          >
            {goalRequired ? 'definir meta' : 'pronto'}
          </button>
        </div>
      </Modal>
      <Modal
        open={dedicatedHintOpen}
        title="sobre o foco dedicado"
        onClose={() => setDedicatedHintOpen(false)}
        className="focus-home-goal-modal focus-home-quickstart-modal focus-home-hint-modal"
        closeIcon="caret"
      >
        <div className="focus-home-goal-editor">
          <p className="focus-home-goal-subtitle">como a meta de hoje é calculada</p>
          <ol className="focus-home-quickstart-list">
            <li>
              <span className="focus-home-quickstart-icon" aria-hidden="true"><Timer size={18} weight="bold" /></span>
              <span><strong>meta de hoje</strong><small>é o tempo diário que você definiu para manter seu ritmo de foco.</small></span>
            </li>
            <li>
              <span className="focus-home-quickstart-icon" aria-hidden="true"><Info size={18} weight="bold" /></span>
              <span><strong>foco dedicado</strong><small>soma o tempo real das sessões registradas hoje, usando também os segundos — não apenas a duração planejada.</small></span>
            </li>
            <li>
              <span className="focus-home-quickstart-icon" aria-hidden="true"><Target size={18} weight="bold" /></span>
              <span><strong>atividades vinculadas</strong><small>organizam o tempo por tarefa e alimentam a visão de duração. Vincular uma atividade não adiciona tempo por si só; o tempo entra quando uma sessão é realizada.</small></span>
            </li>
          </ol>
        </div>
      </Modal>
      <Modal
        open={guideOpen}
        title="primeiros passos"
        onClose={() => setGuideOpen(false)}
        dismissible={!guideRequired}
        className="focus-home-goal-modal focus-home-quickstart-modal"
        closeIcon="caret"
      >
        <div className="focus-home-goal-editor">
          <p className="focus-home-goal-subtitle">um resumo rápido para começar</p>
          <ol className="focus-home-quickstart-list">
            {QUICKSTART_STEPS.map(({ Icon, title, text }) => (
              <li key={title}>
                <span className="focus-home-quickstart-icon" aria-hidden="true"><Icon size={18} weight="bold" /></span>
                <span><strong>{title}</strong><small>{text}</small></span>
              </li>
            ))}
          </ol>
          <button
            type="button"
            className="primary start nexo-welcome-start-button nexo-welcome-neobrutalist-button"
            onClick={() => {
              setGuideOpen(false);
              setGuideRequired(false);
              onQuickstartContinue?.();
            }}
          >
            começar
          </button>
        </div>
      </Modal>
      <Modal
        open={weekHintOpen}
        title="acompanhe sua semana"
        onClose={() => setWeekHintOpen(false)}
        className="focus-home-goal-modal focus-home-quickstart-modal focus-home-hint-modal"
        closeIcon="caret"
      >
        <div className="focus-home-goal-editor">
          <p className="focus-home-goal-subtitle">cada ponto mostra o ritmo dos seus focos</p>
          <ol className="focus-home-quickstart-list">
            <li>
              <span className="focus-home-quickstart-icon" aria-hidden="true"><Info size={18} weight="bold" /></span>
              <span><strong>como ler os pontos</strong><small>eles representam os dias de domingo a sábado. Um ponto vermelho indica que você registrou pelo menos uma sessão naquele dia.</small></span>
            </li>
            <li>
              <span className="focus-home-quickstart-icon" aria-hidden="true"><Timer size={18} weight="bold" /></span>
              <span><strong>o destaque de hoje</strong><small>o contorno vermelho mostra o dia atual — neste momento, {WEEK_LABELS[todayIndex]}. O preenchimento indica se já houve foco registrado.</small></span>
            </li>
            <li>
              <span className="focus-home-quickstart-icon" aria-hidden="true"><Flame size={18} weight="bold" /></span>
              <span><strong>como acompanhar</strong><small>busque manter um ponto ativo por dia e use “foco dedicado” para conferir quanto tempo real você acumulou hoje. Nesta semana, você já focou em {activeWeekDays} {activeWeekDays === 1 ? 'dia' : 'dias'}.</small></span>
            </li>
          </ol>
        </div>
      </Modal>
    </section>
  );
}
