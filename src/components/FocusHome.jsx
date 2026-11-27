import React from 'react';
import { Bell, BellSlash, Check, Gear, Play, Stop } from '@phosphor-icons/react';
import FocusHomeMetrics from './FocusHomeMetrics.jsx';
import FocusHomeActivities from './FocusHomeActivities.jsx';
import FocusTodayTasks from './FocusTodayTasks.jsx';
import FocusOrganization from './FocusOrganization.jsx';
import SessionHistorySummary from './SessionHistorySummary.jsx';
import TextLoop from './TextLoop.jsx';
import { useStored } from '../hooks/useStored';
import {
  firstName, greetingForHour, summarizeActivities,
} from '../lib/focusHome.js';
import { ensureEditorGuideTask } from '../lib/editorGuide.js';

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
  cycleEnabled = false,
  onCycleStart,
  onCycleEnd,
  cycleActions = null,
  onSelectGoal,
  onNewGoal,
  onManageModes,
  onManageGoals,
  onOpenOrganization,
  organizationView,
  onOrganizationViewChange,
  ruleEvents = [],
  onRemoveRuleEvent,
  onClearRuleEvents,
  selectedPlanIds = [],
  setSelectedPlanIds,
  askCompleteId = null,
  onResolveAsk,
  onQuickstartContinue,
  quickstartRequired = false,
  children,
  presentation = 'modal',
}) {
  const [profile] = useStored('professional-profile', {});
  const [planItems, setPlanItems] = useStored('plan-items', []);
  const [storedHiddenOrganizationCards, setStoredHiddenOrganizationCards] = useStored(
    'focus-organization-hidden-cards',
    [],
  );
  const [organizationEditing, setOrganizationEditing] = React.useState(false);
  const [localOrganizationView, setLocalOrganizationView] = React.useState('');
  const [tagCollapsed, setTagCollapsed] = React.useState(false);
  const [revealingMode, setRevealingMode] = React.useState('');
  const organizationSubpageRef = React.useRef(null);
  const chipRefs = React.useRef({});
  // dados salvos corrompidos (null, itens não-objeto) não podem derrubar a Home
  const sessions = React.useMemo(() => (Array.isArray(sessionsProp)
    ? sessionsProp.filter((item) => item && typeof item === 'object') : []), [sessionsProp]);
  const hasActivities = React.useMemo(
    () => summarizeActivities(sessions, goals).length > 0,
    [sessions, goals],
  );
  const modes = Array.isArray(modesProp) ? modesProp.filter((item) => typeof item === 'string') : [];
  const safeMode = typeof mode === 'string' ? mode : '';
  const name = firstName(profile);
  const greeting = `${greetingForHour(new Date().getHours())}${name ? `, ${name}` : ''}`;
  const compactTag = tagCollapsed || Boolean(title.trim());
  const organizationCards = storedHiddenOrganizationCards;
  const currentOrganizationView = organizationView ?? localOrganizationView;
  const setOrganizationView = (nextView) => {
    if (onOrganizationViewChange) onOrganizationViewChange(nextView);
    else setLocalOrganizationView(nextView);
  };

  React.useEffect(() => {
    setTagCollapsed(false);
  }, [mode]);

  React.useEffect(() => {
    if (!revealingMode) return undefined;
    const timer = window.setTimeout(() => setRevealingMode(''), 280);
    return () => window.clearTimeout(timer);
  }, [revealingMode]);

  React.useEffect(() => {
    if (!currentOrganizationView) return;
    const frame = window.requestAnimationFrame(() => {
      organizationSubpageRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [currentOrganizationView]);

  React.useEffect(() => {
    if (active || currentOrganizationView !== 'today') return;
    setPlanItems((previous) => ensureEditorGuideTask(previous));
  }, [active, currentOrganizationView, setPlanItems]);

  const selectMode = (item) => {
    if (item === mode) {
      onModeChange?.(item);
      return;
    }
    setRevealingMode(item);
    onModeChange?.(item);
  };

  const openOrganization = (key) => {
    if (['today', 'week', 'priority', 'recurring', 'completed', 'reminders'].includes(key)) {
      setOrganizationView(key);
      return;
    }
    onOpenOrganization?.(key);
  };

  if (!active && ['today', 'week', 'priority', 'recurring', 'completed', 'reminders'].includes(currentOrganizationView)) {
    const isWeekView = currentOrganizationView === 'week';
    const isRemindersView = currentOrganizationView === 'reminders';
    const viewTitles = {
      today: 'hoje',
      week: 'esta semana',
      priority: 'priorizados',
      recurring: 'recorrentes',
      completed: 'concluídos',
      reminders: 'lembretes',
    };
    const reminderItems = [...(Array.isArray(ruleEvents) ? ruleEvents : [])]
      .filter((event) => event && typeof event === 'object')
      .sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0));
    const eventTypeLabel = (eventType) => ({
      focus_start: 'início do foco',
      focus_elapsed: 'tempo de foco atingido',
      cycle_focus_count: 'quantidade de focos atingida',
      break_end: 'descanso concluído',
      focus_end: 'conclusão do foco',
    }[eventType] || 'aviso disparado');
    const eventStatusLabel = (status) => ({
      confirmed: 'confirmado',
      dismissed: 'dispensado',
      shown: 'exibido',
    }[status] || 'registrado');
    return (
      <div ref={organizationSubpageRef} className="focus-home focus-home-subpage" data-state="idle">
        {isRemindersView ? (
          <>
            <div className="focus-home-subpage-head">
              <h1>{viewTitles[currentOrganizationView]}</h1>
            </div>
          <section className="focus-home-reminders" aria-label="Notificações das regras">
            <div className="focus-home-reminders-toolbar">
              <span>{reminderItems.length} {reminderItems.length === 1 ? 'notificação' : 'notificações'}</span>
              <button
                type="button"
                className="focus-home-reminders-clear"
                aria-label={reminderItems.length > 0 ? 'Limpar todos os lembretes' : 'Nenhum lembrete para limpar'}
                title={reminderItems.length > 0 ? 'Limpar todos os lembretes' : 'Nenhum lembrete para limpar'}
                onClick={onClearRuleEvents}
                disabled={reminderItems.length === 0}
              >
                {reminderItems.length > 0 ? (
                  <Bell size={13} weight="fill" aria-hidden="true" />
                ) : (
                  <BellSlash size={13} weight="fill" aria-hidden="true" />
                )}
              </button>
            </div>
            {reminderItems.length === 0 ? (
              <p className="focus-home-reminders-empty">nenhum lembrete disparado ainda.</p>
            ) : (
              <div className="focus-home-reminders-list">
                {reminderItems.map((event, index) => (
                  <article className="rule-prompt rule-event-prompt focus-home-reminder-prompt" key={event.id}>
                    <div className="rule-prompt-content">
                      <span className="rule-prompt-kicker">
                        aviso {index + 1} de {reminderItems.length}
                        {' · '}
                        {event.category || 'Fundação'}
                      </span>
                      <strong>{String(event.ruleName || 'regra').toLocaleLowerCase('pt-BR')}</strong>
                      <p>{event.message || 'A regra foi disparada.'}</p>
                    </div>
                    <div className="rule-prompt-actions is-dismiss-only">
                      <button
                        type="button"
                        className="primary start-play-button focus-play-button reminder-done-button"
                        aria-label={`Limpar lembrete ${event.ruleName || 'da regra'}`}
                        title="Limpar lembrete"
                        onClick={() => onRemoveRuleEvent?.(event.id)}
                      >
                        <Check size={18} weight="bold" aria-hidden="true" />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
          </>
        ) : (
          <FocusTodayTasks
            planItems={planItems}
            setPlanItems={setPlanItems}
            sessions={sessions}
            selectedIds={selectedPlanIds}
            setSelectedIds={setSelectedPlanIds}
            askCompleteId={askCompleteId}
            onResolveAsk={onResolveAsk}
            period={isWeekView ? 'semana' : 'dia'}
            view={currentOrganizationView}
            pageTitle={(
              <div className="focus-home-subpage-head">
                <h1>{viewTitles[currentOrganizationView]}</h1>
              </div>
            )}
          />
        )}
      </div>
    );
  }

  return (
    <div className="focus-home" data-state={active ? 'active' : 'idle'}>
      {!active && (
        <div className="focus-home-intro">
          <h1 className="focus-home-greeting">{greeting}.</h1>
          <SessionHistorySummary sessions={sessions} goals={goals} />
        </div>
      )}
      {!active && (
        <FocusHomeMetrics
          sessions={sessions}
          planItems={planItems}
          setPlanItems={setPlanItems}
          selectedPlanIds={selectedPlanIds}
          setSelectedPlanIds={setSelectedPlanIds}
          presentation={presentation}
          onQuickstartContinue={onQuickstartContinue}
          quickstartRequired={quickstartRequired}
        />
      )}
      {!active && (
        <FocusOrganization
          onOpen={openOrganization}
          editing={organizationEditing}
          hiddenCards={organizationCards}
          onToggleEditing={() => setOrganizationEditing((current) => !current)}
          ruleEvents={ruleEvents}
          onToggleCard={(key) => setStoredHiddenOrganizationCards((current) => {
            const selected = new Set(Array.isArray(current) ? current : []);
            if (selected.has(key)) selected.delete(key);
            else selected.add(key);
            return [...selected];
          })}
        />
      )}
      {!active && (
        <section className="focus-home-hero" aria-label="Início rápido">
          <div className="focus-home-quick-heading">
            <button
              type="button"
              className="focus-home-gear"
              onClick={onManageModes}
              aria-label="Ajustar modos de foco"
              title="Ajustar modos de foco"
            >
              <Gear size={16} weight="fill" aria-hidden="true" />
            </button>
            <p className="focus-home-label">foco rápido</p>
          </div>
          <div className="focus-home-chips" role="group" aria-label="Modo de foco">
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
          <form
            className="focus-home-quick"
            onSubmit={(event) => event.preventDefault()}
          >
            <div className="focus-home-field">
              {safeMode && (
                <button
                  type="button"
                  className={`focus-home-tag${compactTag ? ' is-collapsed' : ''}${revealingMode === safeMode ? ' is-revealing' : ''}`}
                  style={colors[safeMode] ? { '--chip-color': colors[safeMode] } : undefined}
                  aria-label={`${safeMode.toLocaleLowerCase('pt-BR')}. ${tagCollapsed ? 'Expandir atividade' : 'Minimizar atividade'}`}
                  aria-expanded={!compactTag}
                  onClick={() => setTagCollapsed((collapsed) => !collapsed)}
                >
                  <span className="focus-home-tag-text">
                    <span className="focus-home-tag-name">{safeMode.toLocaleLowerCase('pt-BR')}</span>
                    {Number.isFinite(durations[safeMode]) && (
                      <span className="focus-home-tag-duration">
                        {' • '}
                        {Math.round(durations[safeMode] / 60)}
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
            {!cycleEnabled && (
              <button type="button" className="focus-home-play" aria-label="Iniciar foco" title="Iniciar foco" onClick={() => onStart?.()}>
                <Play size={14} weight="fill" aria-hidden="true" />
              </button>
            )}
            {cycleEnabled && !active && (
              <>
                <button
                  type="button"
                  className="focus-home-play cycle-start-play-button"
                  aria-label="Iniciar ciclo"
                  title="Iniciar ciclo"
                  onClick={() => onCycleStart?.()}
                >
                  <Play size={14} weight="fill" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="start-play-button cycle-end-cycle-button focus-home-cycle-end"
                  aria-label="Encerrar ciclo"
                  title="Encerrar ciclo"
                  onClick={() => onCycleEnd?.()}
                >
                  <Stop size={14} weight="fill" aria-hidden="true" />
                </button>
              </>
            )}
          </form>
          <div className="focus-home-text-loop" aria-hidden="true">
            <TextLoop
              text="foco"
              shape="wave"
              speed={35}
              direction="forward"
              separator="꩜"
              curviness={24}
              tilt={0}
              fontSize={12}
              fontWeight={800}
              letterSpacing={0}
              uppercase={false}
              ribbon
              ribbonColor="#f97316"
              ribbonWidth={60}
              edgeFade={0}
              cross
              crossAngle={16}
              draggable={false}
              scrollBoost={0}
              outline={false}
              pauseOnHover={false}
              crossColor="#f9d1b5"
            />
          </div>
          {cycleActions}
          {children}
        </section>
      )}
      {active && children}
      {!active && (
        <FocusHomeActivities
          sessions={sessions}
          goals={goals}
          colors={colors}
          activeGoal={activeGoal}
          selectionLocked={selectionLocked}
          onSelect={onSelectGoal}
          onNew={onNewGoal}
          onManage={onManageGoals}
          onViewAll={onReview}
        />
      )}
      {!active && sessions.length === 0 && !hasActivities && (
        <section className="focus-home-empty" aria-label="Primeiro foco">
          <strong>seu primeiro foco começa aqui</strong>
          <p>escolha um modo, escreva o que vai fazer e toque em play.<br />seu progresso aparece aqui depois.</p>
        </section>
      )}
    </div>
  );
}
