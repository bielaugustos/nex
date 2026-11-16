import React, { useEffect, useState } from 'react';
import ActiveRulesSelector from '../components/ActiveRulesSelector.jsx';
import RuleCard from '../components/RuleCard';
import RulesOnboarding from '../components/RulesOnboarding.jsx';
import TemplateCard from '../components/TemplateCard';
import Modal from '../components/Modal';
import RuleFormDialog from '../components/RuleFormDialog';
import DataManagement from '../components/DataManagement.jsx';
import NexoAccount from '../components/NexoAccount.jsx';
import FlashcardStudy from '../components/FlashcardStudy.jsx';
import FocusShortcuts from '../components/FocusShortcuts.jsx';
import FocusPlanner from '../components/FocusPlanner.jsx';
import FocusCycleContent from '../components/FocusCycleContent.jsx';
import CycleRoutineDialog from '../components/CycleRoutineDialog.jsx';
import ExplorationGuide from '../components/ExplorationGuide.jsx';
import WaveDivider from '../components/WaveDivider.jsx';
import TextLoop from '../components/TextLoop.jsx';
import { useStored } from '../hooks/useStored';
import { useNexo } from '../store/NexoContext';
import { normalizeNamedRoutine } from '../lib/focusCycle.js';

const defaultCategories = ['Fundação', 'Escrita', 'Estudo', 'Programação'];
export default function Habits({
  studyRequest = null, onStudyConsumed, navigate, onNotice, addRequest = null,
  planningEnabled = false, onPlanningChange,
}) {
  const {
    rules, templates, toggleRule, deleteRule, addRule, editRule, setNotice, ruleEvents,
    sessions, cycle, cycleHistory, customRoutines, configureCycle, setFocusTimerDuration, focusTimer,
    saveCustomRoutine,
  } = useNexo();
  const [customGoals] = useStored('focus-goals', []);
  const [rulesIntro, setRulesIntro] = useStored('rules-onboarding-v1', { status: 'intro', endsAt: null });
  const [flashcards, setFlashcards] = useStored('flashcards', []);
  const [flashcardDecks, setFlashcardDecks] = useStored('flashcard-decks', []);
  const [planItems, setPlanItems] = useStored('plan-items', []);
  const [selectedPlanIds, setSelectedPlanIds] = useState([]);
  const [modal, setModal] = useState('');
  const [ruleCategory, setRuleCategory] = useState('Fundação');
  const [ruleName, setRuleName] = useState('');
  const [ruleDescription, setRuleDescription] = useState('');
  const [ruleTrigger, setRuleTrigger] = useState('focus_start');
  const [ruleAction, setRuleAction] = useState('reminder');
  const [afterMinutes, setAfterMinutes] = useState('25');
  const [afterFocuses, setAfterFocuses] = useState('1');
  const [editingRuleId, setEditingRuleId] = useState(null);
  const [selectedTemplateName, setSelectedTemplateName] = useState('');
  const [rulesEnabled, setRulesEnabled] = useState(false);
  const [flashcardsEnabled, setFlashcardsEnabled] = useState(Boolean(studyRequest));
  const [newCycle, setNewCycle] = useState(null);
  const [cycleError, setCycleError] = useState('');
  const handledAddRequest = React.useRef(0);
  useEffect(() => {
    if (addRequest?.target !== 'Regras' || addRequest.nonce <= handledAddRequest.current) return;
    handledAddRequest.current = addRequest.nonce;
    handleNewRule();
  }, [addRequest]);
  useEffect(() => {
    if (studyRequest) onStudyConsumed?.();
  }, []);

  useEffect(() => {
    const defaultDeckId = 'default';
    if (flashcardDecks.length === 0) {
      setFlashcardDecks([{ id: defaultDeckId, name: 'meu primeiro deck' }]);
    }
    if (flashcards.some((card) => !card.deckId)) {
      setFlashcards((previous) => previous.map((card) => (
        card.deckId ? card : { ...card, deckId: defaultDeckId }
      )));
    }
  }, [flashcardDecks, flashcards, setFlashcardDecks, setFlashcards]);
  const categories = ['Todas', ...defaultCategories, ...customGoals
    .map((goal) => goal.name)
    .filter((name) => name && !defaultCategories.includes(name))];

  const handleSave = (name, description, ruleCategory, trigger, action, minutes, focuses) => {
    if (editingRuleId !== null) {
      const changes = {
        name,
        description,
        category: ruleCategory,
        trigger,
        action,
        afterMinutes: Number(minutes),
        afterFocuses: Number(focuses),
      };
      editRule(editingRuleId, changes);
      setNotice({
        variant: 'info',
        title: 'Regra atualizada',
        message: 'Regra atualizada',
      });
    } else {
      addRule(
        name,
        description,
        ruleCategory,
        trigger,
        action,
        Number(minutes),
        Number(focuses),
      );
      setNotice({
        variant: 'reminder',
        title: 'regra criada',
      });
    }
  };

  const handleClose = () => {
    setModal('');
    setRuleCategory('Fundação');
    setRuleName('');
    setRuleDescription('');
    setRuleTrigger('focus_start');
    setRuleAction('reminder');
    setAfterMinutes('25');
    setAfterFocuses('1');
    setEditingRuleId(null);
  };

  const handleNewRule = () => {
    handleClose();
    setModal('rule');
  };

  const handleEditRule = (rule) => {
    setEditingRuleId(rule.id);
    setRuleCategory(
      rule.trigger === 'cycle_focus_count' || rule.trigger === 'break_end'
        ? 'Todas'
        : rule.category || 'Fundação',
    );
    setRuleName(rule.name);
    setRuleDescription(rule.description || '');
    setRuleTrigger(rule.trigger || 'focus_start');
    setRuleAction(rule.action || 'reminder');
    setAfterMinutes(String(rule.afterMinutes ?? 25));
    setAfterFocuses(String(rule.afterFocuses ?? 1));
    setModal('rule');
  };

  const handleDeleteRule = (id) => {
    const rule = rules.find((item) => item.id === id);
    if (!rule || !window.confirm(`Excluir a regra "${rule.name}"?`)) return;
    deleteRule(id);
  };

  const handleTemplateSelect = (template) => {
    const existingRule = rules.find((rule) => (
      String(rule.name || '').trim().toLocaleLowerCase('pt-BR')
      === template.name.trim().toLocaleLowerCase('pt-BR')
    ));

    if (existingRule) {
      const nextEnabled = !existingRule.enabled;
      toggleRule(existingRule.id);
      setSelectedTemplateName(nextEnabled ? template.name : '');
      return;
    }

    setSelectedTemplateName(template.name);
    handleClose();
    setRuleName(template.name);
    setRuleDescription(template.description);
    if (template.name === 'Modo Zen' || template.name === 'Pausa para Café') {
      setRuleCategory('Todas');
      setRuleTrigger('focus_start');
      setRuleAction('reminder');
    }
    setModal('rule');
  };

  const visibleRules = rules;
  const handleCycleShortcutChange = (enabled) => {
    configureCycle({
      enabled,
      ...(enabled ? {
        routine: cycle.routine,
        preset: cycle.preset || 'classic',
        cycleStartFocusName: cycle.cycleStartFocusName || 'Foco profundo',
        cycleStartCategory: cycle.cycleStartCategory || 'Fundação',
      } : {}),
    });
    if (enabled) {
      setFocusTimerDuration((cycle.routine?.focusMinutes || 25) * 60);
    }
  };

  const saveNewCycle = () => {
    try {
      const routine = normalizeNamedRoutine(newCycle);
      const saved = saveCustomRoutine(routine);
      configureCycle({
        preset: `custom:${saved.id}`,
        routine: saved,
        completedFocus: 0,
        pendingBreak: false,
      });
      setFocusTimerDuration(saved.focusMinutes * 60);
      setCycleError('');
      setNewCycle(null);
      onNotice?.({ variant: 'reminder', title: 'ciclo criado' });
    } catch (error) {
      setCycleError(error.message);
    }
  };

  const handleStartPlanTask = (item) => {
    navigate?.('Foco', { openPlanId: item.id });
  };

  if (rulesIntro?.status !== 'finished') {
    return (
      <div className="rules-onboarding-shell rules-page">
        <RulesOnboarding onFinish={() => setRulesIntro({ status: 'finished', endsAt: null })} />
      </div>
    );
  }

  return (
    <div className="rules-page">
      <div className="rules-text-loop" aria-hidden="true">
        <TextLoop
          text="regras"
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
          ribbonColor="#22C55E"
          ribbonWidth={60}
          edgeFade={0}
          cross
          crossAngle={16}
          draggable={false}
          scrollBoost={0}
          outline={false}
          pauseOnHover={false}
          crossColor="#bbf7d0"
        />
      </div>
      <h2 className="focus-home-section-title">atalhos</h2>
      <FocusShortcuts
        cycle={cycle}
        planningEnabled={planningEnabled}
        onCycleChange={handleCycleShortcutChange}
        onPlanningChange={onPlanningChange}
        cycleDisabled={Boolean(
          focusTimer.running
          || focusTimer.paused
          || focusTimer.elapsed > 0
          || cycle.phase === 'break',
        )}
        wrapperClassName="rules-toggle-cards"
      >
        <article className="planning-toggle-card rules-toggle-card">
          <span>regras</span>
          <label className="planning-toggle">
            <input
              type="checkbox"
              checked={rulesEnabled}
              onChange={(event) => setRulesEnabled(event.target.checked)}
            />
            <span aria-hidden="true"><i /></span>
          </label>
        </article>
        <article className="flashcard-toggle-card rules-toggle-card">
          <span>flashcards</span>
          <label className="planning-toggle">
            <input
              type="checkbox"
              checked={flashcardsEnabled}
              onChange={(event) => setFlashcardsEnabled(event.target.checked)}
            />
            <span aria-hidden="true"><i /></span>
          </label>
        </article>
      </FocusShortcuts>

      <div hidden={!planningEnabled}>
        <FocusPlanner
          items={planItems}
          setItems={setPlanItems}
          sessions={sessions}
          selectedIds={selectedPlanIds}
          setSelectedIds={setSelectedPlanIds}
          disabled={focusTimer.running || focusTimer.paused || focusTimer.elapsed > 0 || cycle.phase === 'break'}
          onStart={handleStartPlanTask}
          navigate={navigate}
          askCompleteId={null}
        />
      </div>
      <div hidden={!cycle.enabled}>
        <FocusCycleContent
          cycle={cycle}
          customRoutines={customRoutines}
          cycleHistory={cycleHistory}
          onConfigure={configureCycle}
          onSetDuration={setFocusTimerDuration}
          onNewRoutine={() => {
            setCycleError('');
            setNewCycle({
              name: '',
              focusMinutes: 25,
              shortBreakMinutes: 5,
              longBreakMinutes: 15,
              focusCount: 4,
            });
          }}
          disabled={Boolean(
            focusTimer.running
            || focusTimer.paused
            || focusTimer.elapsed > 0
            || cycle.phase === 'break',
          )}
        />
      </div>

      <Modal
        open={Boolean(newCycle)}
        title="Novo ciclo"
        onClose={() => {
          setCycleError('');
          setNewCycle(null);
        }}
        variant="drawer"
        closeIcon="caret"
        className="cycle-routine-modal"
      >
        {newCycle && (
          <CycleRoutineDialog
            routine={newCycle}
            error={cycleError}
            onChange={(changes) => setNewCycle((current) => ({ ...current, ...changes }))}
            onSave={saveNewCycle}
          />
        )}
      </Modal>

      <div hidden={!rulesEnabled}>
      <ActiveRulesSelector
        rules={rules}
        onToggle={toggleRule}
        onNewRule={handleNewRule}
      />

      <section className="habits-summary-card">
        <div className="habits-summary-top">
          <span className="habits-summary-count">
            {rules.filter((rule) => rule.enabled).length}
          </span>
        </div>
        <h2>avisos e notificações</h2>
        <p>Pequenas decisões prévias que eliminam a fadiga mental. Transforme intenções profissionais em ações automáticas diárias.</p>
      </section>

      <p className="hint">
        ex: ao iniciar uma atividade / ativar o não perturbe e focar
      </p>

      <h3 className="models-title">MODELOS</h3>
      <div className="templates">
        {templates.map((t) => (
          <TemplateCard
            key={t.name}
            template={t}
            selected={rules.find((rule) => (
              String(rule.name || '').trim().toLocaleLowerCase('pt-BR')
              === t.name.trim().toLocaleLowerCase('pt-BR')
            ))?.enabled ?? selectedTemplateName === t.name}
            onSelect={handleTemplateSelect}
          />
        ))}
      </div>

      <div className="rules">
        {visibleRules.map((r) => (
          <RuleCard
            key={r.id}
            rule={r}
            onToggle={toggleRule}
            onEdit={handleEditRule}
            onDelete={handleDeleteRule}
          />
        ))}
      </div>
      <WaveDivider color="#1e1e1e" waves={18} amplitude={9} strokeWidth={2} />

      <h3 className="models-title recent-rules-title">RECENTE</h3>
      <div className="rules recent-rules">
        {ruleEvents.length === 0 ? (
          <p className="hint">Nenhum lembrete disparado ainda.</p>
        ) : ruleEvents.slice(0, 2).map((event) => (
          <article className="rule" key={event.id}>
            <div className="rule-info">
              <b>{event.ruleName}</b>
              <p>
                {event.eventType === 'focus_start'
                  ? 'Início do foco'
                  : event.eventType === 'focus_elapsed'
                    ? 'Tempo de foco atingido'
                    : event.eventType === 'cycle_focus_count'
                      ? 'Quantidade de focos atingida'
                      : event.eventType === 'break_end'
                        ? 'Descanso concluído'
                        : 'Conclusão do foco'}
                {' · '}
                {event.status === 'confirmed' ? 'Confirmado' : event.status === 'dismissed' ? 'Dispensado' : 'Exibido'}
              </p>
            </div>
          </article>
        ))}
      </div>
      <WaveDivider color="#F97316" waves={18} amplitude={9} strokeWidth={2} />

      <DataManagement />
      <NexoAccount />
      </div>
      <div hidden={!flashcardsEnabled}>
        <FlashcardStudy
          cards={flashcards}
          setCards={setFlashcards}
          decks={flashcardDecks}
          setDecks={setFlashcardDecks}
          studyRequest={studyRequest}
        />
      </div>
      <ExplorationGuide
        cards={flashcards}
        setCards={setFlashcards}
        decks={flashcardDecks}
        setDecks={setFlashcardDecks}
        onNotice={onNotice || setNotice}
        onStudy={(deckId) => {
          setFlashcardsEnabled(true);
          navigate?.('Regras', { studyDeck: deckId });
        }}
      />

      <Modal
        open={modal === 'rule'}
        onClose={handleClose}
        variant="drawer"
        closeIcon="caret"
        className="rule-form-drawer"
      >
        <RuleFormDialog
          name={ruleName}
          description={ruleDescription}
          category={ruleCategory}
          categories={categories}
          trigger={ruleTrigger}
          action={ruleAction}
          afterMinutes={afterMinutes}
          afterFocuses={afterFocuses}
          onAfterMinutesChange={setAfterMinutes}
          onAfterFocusesChange={setAfterFocuses}
          isEditing={editingRuleId !== null}
          onNameChange={setRuleName}
          onDescriptionChange={setRuleDescription}
          onCategoryChange={setRuleCategory}
          onTriggerChange={(value) => {
            setRuleTrigger(value);
            if (value === 'cycle_focus_count' || value === 'break_end') {
              setRuleCategory('Todas');
            }
          }}
          onActionChange={setRuleAction}
          onSave={handleSave}
          onClose={handleClose}
        />
      </Modal>
    </div>
  );
}
