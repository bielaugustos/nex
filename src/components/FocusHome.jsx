import React from 'react';
import { CaretRight, Gear, Play } from '@phosphor-icons/react';
import FocusHomeMetrics from './FocusHomeMetrics.jsx';
import FocusHomeActivities from './FocusHomeActivities.jsx';
import FocusHomeRecent from './FocusHomeRecent.jsx';
import { useStored } from '../hooks/useStored';
import { hoursToday } from '../lib/analytics.js';
import {
  countUnreviewedSessions, firstName, formatFocusHours, greetingForHour,
} from '../lib/focusHome.js';

export default function FocusHome({
  active = false,
  sessions: sessionsProp = [],
  modes: modesProp = [],
  mode = '',
  durations = {},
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
  // dados salvos corrompidos (null, itens não-objeto) não podem derrubar a Home
  const sessions = React.useMemo(() => (Array.isArray(sessionsProp)
    ? sessionsProp.filter((item) => item && typeof item === 'object') : []), [sessionsProp]);
  const modes = Array.isArray(modesProp) ? modesProp.filter((item) => typeof item === 'string') : [];
  const unreviewed = React.useMemo(() => countUnreviewedSessions(sessions), [sessions]);
  const todayLabel = React.useMemo(() => formatFocusHours(hoursToday(sessions)), [sessions]);
  const name = firstName(profile);
  const greeting = `${greetingForHour(new Date().getHours())}${name ? `, ${name}` : ''}`;

  return (
    <div className="focus-home" data-state={active ? 'active' : 'idle'}>
      {!active && (
        <section className="focus-home-hero" aria-label="Início rápido">
          <h1 className="focus-home-greeting">{greeting}.</h1>
          <p className="focus-home-today">hoje: {todayLabel} de foco</p>
          <form
            className="focus-home-quick"
            onSubmit={(event) => { event.preventDefault(); onStart?.(); }}
          >
            <input
              className="focus-home-input"
              value={title}
              maxLength={90}
              autoComplete="off"
              placeholder="o que vai focar?"
              aria-label="o que vai focar"
              onChange={(event) => onTitleChange?.(event.target.value)}
            />
            <button type="submit" className="focus-home-play" aria-label="Iniciar foco" title="Iniciar foco">
              <Play size={18} weight="fill" aria-hidden="true" />
            </button>
          </form>
          <div className="focus-home-chips" role="group" aria-label="Modo de foco">
            {modes.map((item) => (
              <button
                key={item}
                type="button"
                className={`focus-home-chip${item === mode ? ' is-active' : ''}`}
                aria-pressed={item === mode}
                onClick={() => onModeChange?.(item)}
              >
                {item.toLocaleLowerCase('pt-BR')}
                {item === mode && Number.isFinite(durations[item]) && ` · ${Math.round(durations[item] / 60)}min`}
              </button>
            ))}
            <button type="button" className="focus-home-chip" onClick={onNewMode}>+ novo</button>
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
          </div>
        </section>
      )}
      {!active && unreviewed > 0 && onReview && (
        <button type="button" className="focus-home-banner" onClick={onReview}>
          <span className="focus-home-banner-text">
            <strong>{unreviewed} {unreviewed === 1 ? 'sessão sem revisar' : 'sessões sem revisar'}</strong>
            <small>revisar agora</small>
          </span>
          <CaretRight size={18} weight="bold" aria-hidden="true" />
        </button>
      )}
      {!active && sessions.length === 0 && (
        <section className="focus-home-empty" aria-label="Primeiro foco">
          <strong>seu primeiro foco começa aqui</strong>
          <p>escolha um modo, escreva o que vai fazer e toque em play. seu progresso aparece aqui depois.</p>
        </section>
      )}
      {!active && sessions.length > 0 && <FocusHomeMetrics sessions={sessions} />}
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
