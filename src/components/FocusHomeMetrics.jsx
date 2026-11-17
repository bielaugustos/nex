import React, { useState } from 'react';
import { Flame } from '@phosphor-icons/react';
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
import { localDate } from '../models/plan.js';

const RING_PATH_LENGTH = 100;
const GOAL_PROGRESS_COLORS = [
  'var(--color-danger)',
  '#f97316',
  '#eab308',
  '#22c55e',
  '#06b6d4',
  '#3b82f6',
  '#8b5cf6',
  '#ec4899',
];
const WEEK_LABELS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const GOAL_STEP = 5;
const GOAL_PRESETS = [5, 10, 15, 25, 30, 45];

function splitFocusTime(hours) {
  const formatted = formatFocusHours(hours);
  const match = formatted.match(/^(\d+)(.*)$/);
  return { value: match?.[1] || formatted, unit: match?.[2] || '' };
}

export default function FocusHomeMetrics({ sessions = [], planItems = [] }) {
  const [storedGoal, setStoredGoal] = useStored('focus-daily-goal', DEFAULT_DAILY_GOAL_MINUTES);
  const [editing, setEditing] = useState(false);
  const goalMinutes = normalizeDailyGoalMinutes(storedGoal);
  const goalHours = goalMinutes / 60;
  const today = React.useMemo(() => hoursToday(sessions), [sessions]);
  const progress = goalProgress(today, goalHours);
  const remainingMinutes = Math.max(0, Math.round(goalMinutes - today * 60));
  const streak = React.useMemo(() => currentStreak(sessions), [sessions]);
  const bars = React.useMemo(() => dailyBars(sessions, goalHours * 2), [sessions, goalHours]);
  const activity = React.useMemo(() => dailyBarActivity(sessions), [sessions]);
  const todayIndex = new Date().getDay();
  const todayDisplay = splitFocusTime(today);
  const goalDisplay = splitFocusTime(goalHours);
  const prioritizedTask = React.useMemo(
    () => (Array.isArray(planItems) ? planItems : []).find((item) => !item?.completed && item.priority === 'alta'),
    [planItems],
  );
  const recurringTask = React.useMemo(
    () => (Array.isArray(planItems) ? planItems : []).find((item) => !item?.completed && item.repeat),
    [planItems],
  );
  const todayTask = React.useMemo(
    () => (Array.isArray(planItems) ? planItems : []).find((item) => !item?.completed && item.date === localDate()),
    [planItems],
  );
  const progressColor = GOAL_PROGRESS_COLORS[
    Math.min(GOAL_PROGRESS_COLORS.length - 1, Math.floor(progress * GOAL_PROGRESS_COLORS.length))
  ];
  const changeGoal = (delta) => setStoredGoal(normalizeDailyGoalMinutes(goalMinutes + delta));
  const selectPreset = (minutes) => setStoredGoal(normalizeDailyGoalMinutes(minutes));

  return (
    <section className="focus-home-metrics" aria-label="Métricas de hoje">
      <div className="focus-home-carousel" role="list" tabIndex={0} aria-label="Métricas de foco, role para o lado">
        <button
          type="button"
          className="focus-home-metric focus-home-metric-goal"
          role="listitem"
          aria-label={`Meta do dia: ${Math.round(progress * 100)}% de ${formatFocusHours(goalHours)}. Ajustar meta`}
          onClick={() => setEditing(true)}
        >
          <svg viewBox="0 0 120 120" width="112" height="112" aria-hidden="true">
            <defs>
              <filter id="focus-home-ring-wave" x="-8%" y="-8%" width="116%" height="116%">
                <feTurbulence
                  type="fractalNoise"
                  baseFrequency="0.018 0.06"
                  numOctaves="1"
                  seed="3"
                  result="ring-noise"
                >
                  <animate
                    attributeName="baseFrequency"
                    values="0.018 0.06;0.022 0.07;0.018 0.06"
                    dur="6s"
                    repeatCount="indefinite"
                  />
                </feTurbulence>
                <feDisplacementMap
                  in="SourceGraphic"
                  in2="ring-noise"
                  scale="1.4"
                  xChannelSelector="R"
                  yChannelSelector="G"
                />
              </filter>
            </defs>
            <rect x="6" y="6" width="108" height="108" rx="40" pathLength={RING_PATH_LENGTH} className="focus-home-ring-background" />
            <rect x="10" y="10" width="100" height="100" rx="36" pathLength={RING_PATH_LENGTH} className="focus-home-ring-track" />
            <rect
              x="14"
              y="14"
              width="92"
              height="92"
              rx="32"
              className="focus-home-ring-value"
              style={{ stroke: progressColor }}
              pathLength={RING_PATH_LENGTH}
              strokeDasharray={RING_PATH_LENGTH}
              strokeDashoffset={RING_PATH_LENGTH * (1 - progress)}
              filter="url(#focus-home-ring-wave)"
            />
            <text x="60" y="60" textAnchor="middle" dominantBaseline="central" className="focus-home-ring-label">
              {Math.round(progress * 100)}%
            </text>
          </svg>
          <span className="focus-home-metric-goal-content">
            <span className="focus-home-goal-heading">
              <small>meta de hoje</small>
              {(prioritizedTask || recurringTask) && (
                <span className="focus-home-goal-chips">
                  {prioritizedTask && (
                    <span className="focus-home-task-chip focus-home-priority-chip" title={prioritizedTask.title}>
                      {prioritizedTask.title}
                    </span>
                  )}
                  {recurringTask && (
                    <span className="focus-home-task-chip focus-home-recurring-chip" title={recurringTask.title}>
                      {recurringTask.title}
                    </span>
                  )}
                  {todayTask && (
                    <span className="focus-home-task-chip focus-home-today-chip" title={todayTask.title}>
                      {todayTask.title}
                    </span>
                  )}
                </span>
              )}
            </span>
            <strong className="focus-home-goal-progress">
              <span className="focus-home-goal-current">
                <b>{todayDisplay.value}</b>
                <em>{todayDisplay.unit}</em>
              </span>
              <span className="focus-home-goal-divider"> / </span>
              <span className="focus-home-goal-target">
                {goalDisplay.value}<em>{goalDisplay.unit}</em>
              </span>
            </strong>
            <span className="focus-home-metric-goal-remaining">
              {remainingMinutes > 0 ? `+ ${formatFocusHours(remainingMinutes / 60)} para concluir` : 'meta concluída'}
            </span>
          </span>
        </button>
        <article className="focus-home-metric focus-home-metric-streak" role="listitem" aria-label={`Sequência de ${streak} dias`}>
          <Flame size={28} weight="fill" aria-hidden="true" />
          <span>
            <strong>{streak}</strong>
            <small>{streak === 1 ? 'dia seguido' : 'dias seguidos'}</small>
          </span>
        </article>
        <article className="focus-home-metric focus-home-metric-week" role="listitem" aria-label="Foco da semana">
          <small>esta semana</small>
          <div className="focus-home-week-dots" aria-hidden="true">
            {bars.map((_, index) => (
              <i
                key={WEEK_LABELS[index]}
                className={`${activity[index] ? 'is-active' : ''}${index === todayIndex ? ' is-today' : ''}`}
              />
            ))}
          </div>
        </article>
      </div>
      <Modal
        open={editing}
        title="meta diária"
        onClose={() => setEditing(false)}
        className="focus-home-goal-modal"
        closeAnimation="focus-home-goal"
        closeAnimationDuration={420}
      >
        <div className="focus-home-goal-editor">
          <p className="focus-home-goal-subtitle">mínimo recomendado para manter o hábito</p>
          <div className="focus-home-goal-presets" aria-label="Metas rápidas">
            {GOAL_PRESETS.map((minutes) => (
              <button
                key={minutes}
                type="button"
                className={goalMinutes === minutes ? 'is-selected' : ''}
                aria-pressed={goalMinutes === minutes}
                onClick={() => selectPreset(minutes)}
              >
                {minutes}
              </button>
            ))}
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
            onClick={() => setEditing(false)}
          >
            pronto
          </button>
        </div>
      </Modal>
    </section>
  );
}
