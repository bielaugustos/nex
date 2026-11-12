import React, { useState } from 'react';
import { Flame } from '@phosphor-icons/react';
import Modal from './Modal.jsx';
import { useStored } from '../hooks/useStored';
import { currentStreak, dailyBars, hoursToday } from '../lib/analytics.js';
import {
  DEFAULT_DAILY_GOAL_MINUTES,
  MAX_DAILY_GOAL_MINUTES,
  MIN_DAILY_GOAL_MINUTES,
  formatFocusHours,
  goalProgress,
  normalizeDailyGoalMinutes,
} from '../lib/focusHome.js';

const RADIUS = 22;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const WEEK_LABELS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const GOAL_STEP = 30;

export default function FocusHomeMetrics({ sessions = [] }) {
  const [storedGoal, setStoredGoal] = useStored('focus-daily-goal', DEFAULT_DAILY_GOAL_MINUTES);
  const [editing, setEditing] = useState(false);
  const goalMinutes = normalizeDailyGoalMinutes(storedGoal);
  const goalHours = goalMinutes / 60;
  const today = React.useMemo(() => hoursToday(sessions), [sessions]);
  const progress = goalProgress(today, goalHours);
  const streak = React.useMemo(() => currentStreak(sessions), [sessions]);
  const bars = React.useMemo(() => dailyBars(sessions, goalHours * 2), [sessions, goalHours]);
  const todayIndex = new Date().getDay();
  const changeGoal = (delta) => setStoredGoal(normalizeDailyGoalMinutes(goalMinutes + delta));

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
          <svg viewBox="0 0 56 56" width="56" height="56" aria-hidden="true">
            <circle cx="28" cy="28" r={RADIUS} className="focus-home-ring-track" />
            <circle
              cx="28"
              cy="28"
              r={RADIUS}
              className="focus-home-ring-value"
              strokeDasharray={CIRCUMFERENCE}
              strokeDashoffset={CIRCUMFERENCE * (1 - progress)}
              transform="rotate(-90 28 28)"
            />
          </svg>
          <strong>{formatFocusHours(today)}/{formatFocusHours(goalHours)}</strong>
          <small>meta</small>
        </button>
        <article className="focus-home-metric" role="listitem" aria-label={`Sequência de ${streak} dias`}>
          <Flame size={32} weight="fill" aria-hidden="true" />
          <strong>{streak}</strong>
          <small>{streak === 1 ? 'dia seq.' : 'dias seq.'}</small>
        </article>
        <article className="focus-home-metric" role="listitem" aria-label="Foco da semana">
          <div className="focus-home-bars" aria-hidden="true">
            {bars.map((height, index) => (
              <span key={WEEK_LABELS[index]} className="focus-home-bar-col">
                <i
                  className={index === todayIndex ? 'is-today' : ''}
                  style={{ height: `${Math.min(100, height)}%` }}
                />
                <b>{WEEK_LABELS[index].charAt(0)}</b>
              </span>
            ))}
          </div>
          <small>semana</small>
        </article>
      </div>
      <Modal
        open={editing}
        title="meta diária"
        onClose={() => setEditing(false)}
        className="focus-home-goal-modal"
      >
        <div className="focus-home-goal-editor">
          <h3>meta diária de foco</h3>
          <div className="focus-home-goal-controls">
            <button
              type="button"
              aria-label="Reduzir meta diária"
              disabled={goalMinutes <= MIN_DAILY_GOAL_MINUTES}
              onClick={() => changeGoal(-GOAL_STEP)}
            >
              −
            </button>
            <strong aria-live="polite">{formatFocusHours(goalHours)}</strong>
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
            className="primary nexo-welcome-start-button nexo-welcome-neobrutalist-button"
            onClick={() => setEditing(false)}
          >
            pronto
          </button>
        </div>
      </Modal>
    </section>
  );
}
