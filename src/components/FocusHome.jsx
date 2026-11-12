import React from 'react';
import { CaretRight, Gear, Play } from '@phosphor-icons/react';
import FocusHomeMetrics from './FocusHomeMetrics.jsx';
import FocusHomeActivities from './FocusHomeActivities.jsx';
import FocusHomeRecent from './FocusHomeRecent.jsx';
import SessionHistorySummary from './SessionHistorySummary.jsx';
import { useStored } from '../hooks/useStored';
import { hoursToday } from '../lib/analytics.js';
import {
  firstName, formatFocusHours, greetingForHour,
} from '../lib/focusHome.js';

export default function FocusHome({
  active = false,
  sessions: sessionsProp = [],
  modes: modesProp = [],
  mode = '',
  durations = {},
  colors = {},
  title = '',
  onTitleChange,
  onModeChange,
  onNewMode,
  onStart,
  onReview,
  onOpenSession,
  goals = [],
  activeGoal = '',
  onSelectGoal,
  onNewGoal,
  onManageModes,
  onManageGoals,
  children,
}) {
  const [profile] = useStored('professional-profile', {});
  const [quickFocusCollapsed, setQuickFocusCollapsed] = React.useState(false);
  // dados salvos corrompidos (null, itens não-objeto) não podem derrubar a Home
  const sessions = React.useMemo(() => (Array.isArray(sessionsProp)
    ? sessionsProp.filter((item) => item && typeof item === 'object') : []), [sessionsProp]);
  const modes = Array.isArray(modesProp) ? modesProp.filter((item) => typeof item === 'string') : [];
  const todayLabel = React.useMemo(() => formatFocusHours(hoursToday(sessions)), [sessions]);
  const name = firstName(profile);
  const greeting = `${greetingForHour(new Date().getHours())}${name ? `, ${name}` : ''}`;

  return (
    <div className="focus-home" data-state={active ? 'active' : 'idle'}>
      {!active && (
        <div className="focus-home-intro">
          <h1 className="focus-home-greeting">{greeting}.</h1>
          <p className="focus-home-today">{todayLabel} de foco</p>
          <SessionHistorySummary sessions={sessions} goals={goals} />
        </div>
      )}
      {!active && <FocusHomeMetrics sessions={sessions} />}
      {!active && (
        <section className="focus-home-hero" aria-label="Início rápido">
          <p className="focus-home-label">foco rápido</p>
          {quickFocusCollapsed ? (
            <button
              type="button"
              className="focus-home-quick-collapsed"
              style={colors[mode] ? { '--chip-color': colors[mode] } : undefined}
              aria-label="Expandir foco rápido"
              title="Expandir foco rápido"
              onClick={() => setQuickFocusCollapsed(false)}
            >
              <CaretRight size={18} weight="bold" aria-hidden="true" />
            </button>
          ) : (
            <form
              className="focus-home-quick"
              onSubmit={(event) => { event.preventDefault(); onStart?.(); }}
            >
              <div className="focus-home-field">
                {mode && (
                  <span
                    className="focus-home-tag"
                    style={colors[mode] ? { '--chip-color': colors[mode] } : undefined}
                  >
                    {mode.toLocaleLowerCase('pt-BR')}
                    {Number.isFinite(durations[mode]) && ` · ${Math.round(durations[mode] / 60)}min`}
                  </span>
                )}
                <input
                  className="focus-home-input"
                  value={title}
                  maxLength={90}
                  autoComplete="off"
                  placeholder="o que vai focar?"
                  aria-label="o que vai focar"
                  onChange={(event) => {
                    setQuickFocusCollapsed(false);
                    onTitleChange?.(event.target.value);
                  }}
                />
              </div>
              <button type="submit" className="focus-home-play" aria-label="Iniciar foco" title="Iniciar foco">
                <Play size={18} weight="fill" aria-hidden="true" />
              </button>
            </form>
          )}
          <div className="focus-home-chips" role="group" aria-label="Modo de foco">
            {onManageModes && (
              <button
                type="button"
                className="focus-home-gear"
                onClick={onManageModes}
                aria-label="Ajustar modos de foco"
                title="Ajustar modos de foco"
              >
                <Gear size={16} aria-hidden="true" />
              </button>
            )}
            {modes.map((item) => (
              <button
                key={item}
                type="button"
                className={`focus-home-chip${item === mode ? ' is-active' : ''}`}
                aria-pressed={item === mode}
                style={colors[item] ? { '--chip-color': colors[item] } : undefined}
                onClick={() => {
                  if (item === mode) {
                    setQuickFocusCollapsed(true);
                    return;
                  }
                  setQuickFocusCollapsed(false);
                  onModeChange?.(item);
                }}
              >
                {item.toLocaleLowerCase('pt-BR')}
                {Number.isFinite(durations[item]) && ` · ${Math.round(durations[item] / 60)}min`}
              </button>
            ))}
            <button type="button" className="focus-home-chip is-new" onClick={onNewMode}>+ novo</button>
          </div>
        </section>
      )}
      {!active && sessions.length === 0 && (
        <section className="focus-home-empty" aria-label="Primeiro foco">
          <strong>seu primeiro foco começa aqui</strong>
          <p>escolha um modo, escreva o que vai fazer e toque em play. seu progresso aparece aqui depois.</p>
        </section>
      )}
      {!active && (
        <FocusHomeActivities
          sessions={sessions}
          goals={goals}
          activeGoal={activeGoal}
          onSelect={onSelectGoal}
          onNew={onNewGoal}
          onManage={onManageGoals}
        />
      )}
      {!active && <FocusHomeRecent sessions={sessions} onOpen={onOpenSession ?? onReview} />}
      {children}
    </div>
  );
}
