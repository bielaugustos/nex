import React from 'react';
import { Gear, Play } from '@phosphor-icons/react';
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
  selectionLocked = false,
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
  const [tagCollapsed, setTagCollapsed] = React.useState(false);
  const [selectionGhost, setSelectionGhost] = React.useState(null);
  const tagRef = React.useRef(null);
  const chipRefs = React.useRef({});
  // dados salvos corrompidos (null, itens não-objeto) não podem derrubar a Home
  const sessions = React.useMemo(() => (Array.isArray(sessionsProp)
    ? sessionsProp.filter((item) => item && typeof item === 'object') : []), [sessionsProp]);
  const modes = Array.isArray(modesProp) ? modesProp.filter((item) => typeof item === 'string') : [];
  const todayLabel = React.useMemo(() => formatFocusHours(hoursToday(sessions)), [sessions]);
  const name = firstName(profile);
  const greeting = `${greetingForHour(new Date().getHours())}${name ? `, ${name}` : ''}`;
  const compactTag = tagCollapsed || Boolean(title.trim());

  React.useEffect(() => {
    setTagCollapsed(false);
  }, [mode]);

  React.useEffect(() => {
    if (!selectionGhost || selectionGhost.name !== mode || !tagRef.current) return undefined;
    const ghost = document.querySelector('.focus-home-selection-ghost');
    if (!ghost) return undefined;
    const target = tagRef.current.getBoundingClientRect();
    const animation = ghost.animate([
      {
        left: `${selectionGhost.rect.left}px`,
        top: `${selectionGhost.rect.top}px`,
        width: `${selectionGhost.rect.width}px`,
        height: `${selectionGhost.rect.height}px`,
        borderRadius: `${selectionGhost.radius}px`,
        opacity: 1,
      },
      {
        left: `${target.left}px`,
        top: `${target.top}px`,
        width: `${target.width}px`,
        height: `${target.height}px`,
        borderRadius: '8px',
        opacity: 0,
      },
    ], { duration: 480, easing: 'cubic-bezier(.22, 1, .36, 1)', fill: 'forwards' });
    animation.finished.then(() => setSelectionGhost(null)).catch(() => {});
    return () => animation.cancel();
  }, [mode, selectionGhost]);

  const selectMode = (item) => {
    if (item === mode) {
      onModeChange?.(item);
      return;
    }
    const chip = chipRefs.current[item];
    const rect = chip?.getBoundingClientRect();
    const computed = chip ? window.getComputedStyle(chip) : null;
    if (rect && computed) {
      setSelectionGhost({
        name: item,
        rect: { left: rect.left, top: rect.top, width: rect.width, height: rect.height },
        radius: Number.parseFloat(computed.borderTopLeftRadius) || 6,
        background: computed.backgroundColor,
        border: computed.borderTopColor,
        color: computed.color,
      });
    }
    onModeChange?.(item);
  };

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
          <form
            className="focus-home-quick"
            onSubmit={(event) => { event.preventDefault(); onStart?.(); }}
          >
            <div className="focus-home-field">
              {mode && (
                <button
                  type="button"
                  ref={tagRef}
                  className={`focus-home-tag${compactTag ? ' is-collapsed' : ''}`}
                  style={colors[mode] ? { '--chip-color': colors[mode] } : undefined}
                  aria-label={`${mode.toLocaleLowerCase('pt-BR')}. ${tagCollapsed ? 'Expandir atividade' : 'Minimizar atividade'}`}
                  aria-expanded={!compactTag}
                  onClick={() => setTagCollapsed((collapsed) => !collapsed)}
                >
                  <span className="focus-home-tag-text">
                    <span className="focus-home-tag-name">{mode.toLocaleLowerCase('pt-BR')}</span>
                    {Number.isFinite(durations[mode]) && (
                      <span className="focus-home-tag-duration">
                        {' • '}
                        {Math.round(durations[mode] / 60)}
                        min
                      </span>
                    )}
                  </span>
                </button>
              )}
              <input
                className="focus-home-input"
                value={title}
                maxLength={90}
                autoComplete="off"
                placeholder="o que vai focar?"
                aria-label="o que vai focar"
                onChange={(event) => onTitleChange?.(event.target.value)}
              />
            </div>
            <button type="submit" className="focus-home-play" aria-label="Iniciar foco" title="Iniciar foco">
              <Play size={18} weight="fill" aria-hidden="true" />
            </button>
          </form>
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
                disabled={selectionLocked}
                aria-pressed={item === mode}
                style={colors[item] ? { '--chip-color': colors[item] } : undefined}
                ref={(element) => { chipRefs.current[item] = element; }}
                onClick={() => selectMode(item)}
              >
                {item.toLocaleLowerCase('pt-BR')}
                {Number.isFinite(durations[item]) && ` · ${Math.round(durations[item] / 60)}min`}
              </button>
            ))}
            <button type="button" className="focus-home-chip is-new" onClick={onNewMode}>+ novo</button>
          </div>
        </section>
      )}
      {selectionGhost && (
        <span
          className="focus-home-selection-ghost"
          style={{
            left: selectionGhost.rect.left,
            top: selectionGhost.rect.top,
            width: selectionGhost.rect.width,
            height: selectionGhost.rect.height,
            borderRadius: selectionGhost.radius,
            background: selectionGhost.background,
            borderColor: selectionGhost.border,
            color: selectionGhost.color,
          }}
          aria-hidden="true"
        >
          {selectionGhost.name.toLocaleLowerCase('pt-BR')}
        </span>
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
          selectionLocked={selectionLocked}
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
