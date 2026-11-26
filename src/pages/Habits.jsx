import React, { useEffect, useState } from 'react';
import ActiveRulesSelector from '../features/habits/ActiveRulesSelector.jsx';
import RuleCard from '../features/habits/RuleCard';
import RulesOnboarding from '../features/habits/RulesOnboarding.jsx';
import TemplateCard from '../features/habits/TemplateCard';
import Modal from '../components/Modal';
import RuleFormDialog from '../features/habits/RuleFormDialog';
import DataManagement from '../components/DataManagement.jsx';
import NexoAccount from '../components/NexoAccount.jsx';
import { ENGINEERING_DECK_ID, createEngineeringStarterCards, createStarterCards } from '../models/flashcard.js';
import FlashcardStudy from '../features/habits/FlashcardStudy.jsx';
import FocusCycleContent from '../features/habits/FocusCycleContent.jsx';
import CycleRoutineDialog from '../components/CycleRoutineDialog.jsx';
import ExplorationGuide from '../features/habits/ExplorationGuide.jsx';
import TextLoop from '../components/TextLoop.jsx';
import { PaperPlaneTilt } from '@phosphor-icons/react';
import { useStored } from '../hooks/useStored';
import { useNexo } from '../store/NexoContext';
import { normalizeNamedRoutine } from '../lib/focusCycle.js';

const defaultCategories = ['Fundação', 'Escrita', 'Estudo', 'Programação'];

export default function Habits({
  studyRequest = null, onStudyConsumed, navigate, onNotice, addRequest = null,
  flashcardDeckOpen = false, flashcardDeckBackRequest = null, onFlashcardDeckOpenChange,
}) {
  const {
    rules, templates, toggleRule, deleteRule, addRule, editRule, setNotice, ruleEvents,
    sessions, cycle, cycleHistory, customRoutines, configureCycle, setFocusTimerDuration, focusTimer,
    saveCustomRoutine, deleteCustomRoutine,
  } = useNexo();
  const [customGoals] = useStored('focus-goals', []);
  const [newFocusPresentation] = useStored('new-focus-presentation', 'modal');
  const [rulesIntro, setRulesIntro] = useStored('rules-onboarding-v1', { status: 'intro', endsAt: null });
  const [flashcards, setFlashcards] = useStored('flashcards', []);
  const [flashcardDecks, setFlashcardDecks] = useStored('flashcard-decks', []);
  const [starterSeeded, setStarterSeeded] = useStored('flashcards-starter-seeded', false);
  const [engineeringSeeded, setEngineeringSeeded] = useStored('flashcards-engineering-seeded', false);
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
  const [rulesEnabled, setRulesEnabled] = useState(true);
  const [flashcardsEnabled, setFlashcardsEnabled] = useStored('rules-flashcards-enabled', false);
  const [selectedModule, setSelectedModule] = useStored('rules-last-module', 'rules');
  const [aiPrompt, setAiPrompt] = useState('');
  const [newCycle, setNewCycle] = useState(null);
  const [editingCycle, setEditingCycle] = useState(null);
  const [cycleError, setCycleError] = useState('');
  const handledAddRequest = React.useRef(0);
  useEffect(() => {
    if (addRequest?.target !== 'Regras' || addRequest.nonce <= handledAddRequest.current) return;
    handledAddRequest.current = addRequest.nonce;
    handleNewRule();
  }, [addRequest]);
  useEffect(() => {
    if (studyRequest) {
      setFlashcardsEnabled(true);
      setSelectedModule('flashcards');
      onStudyConsumed?.();
    } else if (cycle.enabled) {
      setRulesEnabled(false);
      setFlashcardsEnabled(false);
      setSelectedModule('cycles');
    } else if (flashcardsEnabled) {
      setRulesEnabled(false);
      setSelectedModule('flashcards');
    } else {
      setRulesEnabled(true);
      setSelectedModule('rules');
    }
  }, []);
  useEffect(() => {
    if (selectedModule === 'planning') setSelectedModule('cycles');
  }, [selectedModule]);

  useEffect(() => {
    const defaultDeckId = 'default';
    if (flashcardDecks.length === 0) {
      setFlashcardDecks([{
        id: defaultDeckId,
        name: 'meu primeiro deck',
        sourceLang: 'inglês',
        destLang: 'português',
      }]);
    } else if (flashcardDecks.some((deck) => !deck.sourceLang || !deck.destLang)) {
      setFlashcardDecks((previous) => previous.map((deck) => ({
        ...deck,
        sourceLang: deck.sourceLang || 'inglês',
        destLang: deck.destLang || 'português',
      })));
    }
    if (!starterSeeded) {
      setStarterSeeded(true);
      if (flashcards.length === 0 && (flashcardDecks.length === 0 || flashcardDecks.some((deck) => deck.id === defaultDeckId))) setFlashcards(createStarterCards(defaultDeckId));
    }
    if (flashcardDecks.some((deck) => deck.id === ENGINEERING_DECK_ID && !deck.color)) {
      setFlashcardDecks((previous) => previous.map((deck) => (
        deck.id === ENGINEERING_DECK_ID && !deck.color ? { ...deck, color: '#38bdf8' } : deck
      )));
    }
    if (!engineeringSeeded) {
      setEngineeringSeeded(true);
      setFlashcardDecks((previous) => (previous.some((deck) => deck.id === ENGINEERING_DECK_ID)
        ? previous
        : [...previous, { id: ENGINEERING_DECK_ID, name: 'engenharia', color: '#38bdf8', sourceLang: 'português', destLang: 'português' }]));
      setFlashcards((previous) => [...previous, ...createEngineeringStarterCards()]);
    }
    if (flashcards.some((card) => !card.deckId)) {
      setFlashcards((previous) => previous.map((card) => (
        card.deckId ? card : { ...card, deckId: defaultDeckId }
      )));
    }
  }, [flashcardDecks, flashcards, starterSeeded, setStarterSeeded, engineeringSeeded, setEngineeringSeeded, setFlashcardDecks, setFlashcards]);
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
        variant: 'reminder',
        title: 'regra atualizada',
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
      } : { completedFocus: 0, pendingBreak: false }),
    });
    if (enabled) {
      setFocusTimerDuration((cycle.routine?.focusMinutes || 25) * 60);
    }
  };

  const handleAiPromptSubmit = (event) => {
    event.preventDefault();
    const prompt = aiPrompt.trim();
    if (!prompt) return;
    handleClose();
    setRuleName(prompt);
    setRuleDescription('');
    setAiPrompt('');
    setModal('rule');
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
  const saveEditedCycle = () => {
    try {
      const routine = normalizeNamedRoutine(editingCycle);
      const saved = saveCustomRoutine({ ...routine, id: editingCycle.id });
      if (cycle.preset === `custom:${saved.id}`) {
        configureCycle({ routine: saved, completedFocus: 0, pendingBreak: false });
        setFocusTimerDuration(saved.focusMinutes * 60);
      }
      setCycleError('');
      setEditingCycle(null);
      onNotice?.({ variant: 'reminder', title: 'ciclo atualizado' });
    } catch (error) {
      setCycleError(error.message);
    }
  };
  const removeCycle = (item) => {
    if (!item.preset.startsWith('custom:')) return;
    if (!window.confirm('Excluir este ciclo?')) return;
    try {
      deleteCustomRoutine(item.id);
      setCycleError('');
    } catch (error) {
      setCycleError(error.message);
    }
  };
  const hasEnabledModule = cycle.enabled || rulesEnabled || flashcardsEnabled;

  if (rulesIntro?.status !== 'finished') {
    return (
      <div className="rules-onboarding-shell rules-page">
        <RulesOnboarding onFinish={() => setRulesIntro({ status: 'finished', endsAt: null })} />
      </div>
    );
  }

  return (
    <div className="rules-page">
      {!flashcardDeckOpen && (
        <div className="rules-text-loop" aria-hidden="true">
          <TextLoop
            text="regras"
            shape="wave"
            speed={35}
            direction="forward"
            separator="꩜"
            curviness={26}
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
      )}
      {!flashcardDeckOpen && (
        <>
          <div className={`rules-module-cards${!hasEnabledModule ? ' is-all-disabled' : ''}`} aria-label="Módulos de foco">
            {rulesEnabled && rules.length === 0 && (
              <span className="active-rules-empty-hint">
                <strong>avisos e notificações</strong>
                <span>crie sua primeira regra para transformar intenções em ações automáticas diárias.</span>
              </span>
            )}
            {cycle.enabled && customRoutines.length === 0 && (
              <span className="active-rules-empty-hint active-cycles-empty-hint">
                <strong>ciclos de foco</strong>
                <span>ative para organizar seus focos e intervalos em uma rotina.</span>
              </span>
            )}
            {flashcardsEnabled && flashcards.length === 0 && (
              <span className="active-rules-empty-hint active-flashcards-empty-hint">
                <strong>flashcards</strong>
                <span>crie seu primeiro cartão para começar a revisar e memorizar.</span>
              </span>
            )}
            {[
            { id: 'rules', label: 'regras', enabled: rulesEnabled },
            { id: 'cycles', label: 'ciclos', enabled: cycle.enabled },
            { id: 'flashcards', label: 'flashcards', enabled: flashcardsEnabled },
            ].map((module) => (
            <article
              key={module.id}
              className={`rules-module-card module-${module.id}${selectedModule === module.id ? ' is-selected' : ''}${!module.enabled && module.id === 'flashcards' ? ' is-disabled' : ''}`}
              role="button"
              tabIndex={!module.enabled && module.id === 'flashcards' ? -1 : 0}
              aria-disabled={!module.enabled && module.id === 'flashcards'}
              aria-pressed={selectedModule === module.id}
              onClick={() => {
                if (!module.enabled && module.id === 'flashcards') return;
                setSelectedModule(module.id);
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  if (!module.enabled && module.id === 'flashcards') return;
                  setSelectedModule(module.id);
                }
              }}
            >
                <span>{module.label}</span>
                {module.id === 'cycles' && cycle.completedFocus > 0 && (
                  <b className="focus-feature-badge" aria-hidden="true">{cycle.completedFocus}</b>
                )}
                <label
                  className={module.id === 'cycles' ? 'ios-focus-toggle' : 'planning-toggle'}
                  onClick={(event) => {
                    event.stopPropagation();
                    setSelectedModule(module.id);
                  }}
                >
                  <input
                    type="checkbox"
                    checked={module.enabled}
                    disabled={module.id === 'cycles' && Boolean(
                      focusTimer.running
                      || focusTimer.paused
                      || focusTimer.elapsed > 0
                      || cycle.phase === 'break',
                    )}
                    onChange={(event) => {
                      const enabled = event.target.checked;
                      setSelectedModule(module.id);
                      if (module.id === 'cycles') {
                        handleCycleShortcutChange(enabled);
                        if (enabled) {
                          setRulesEnabled(false);
                          setFlashcardsEnabled(false);
                        }
                      }
                      if (module.id === 'rules') {
                        setRulesEnabled(enabled);
                        if (enabled) {
                          setFlashcardsEnabled(false);
                          handleCycleShortcutChange(false);
                        }
                      }
                      if (module.id === 'flashcards') {
                        setFlashcardsEnabled(enabled);
                        if (enabled) {
                          setRulesEnabled(false);
                          handleCycleShortcutChange(false);
                        }
                      }
                    }}
                  />
                  <span aria-hidden="true"><i /></span>
                </label>
              </article>
            ))}
          </div>
        </>
      )}

      {cycle.enabled && selectedModule === 'cycles' && (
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
          onEditRoutine={(item) => {
            setCycleError('');
            setEditingCycle({
              ...item,
              name: item.name || item.label,
              id: item.id,
            });
          }}
          onDeleteRoutine={removeCycle}
          routineActionsDisabled={Boolean(
            focusTimer.running
            || focusTimer.paused
            || focusTimer.elapsed > 0
            || cycle.completedFocus > 0
            || cycle.phase === 'break',
          )}
          disabled={Boolean(
            focusTimer.running
            || focusTimer.paused
            || focusTimer.elapsed > 0
            || cycle.phase === 'break',
          )}
        />
      )}

      <Modal
        open={Boolean(newCycle || editingCycle)}
        title={editingCycle ? 'Editar ciclo' : 'Novo ciclo'}
        onClose={() => {
          setCycleError('');
          setNewCycle(null);
          setEditingCycle(null);
        }}
        variant={newFocusPresentation === 'drawer' ? 'drawer' : 'default'}
        closeIcon="caret"
        className="cycle-routine-modal"
      >
        {(newCycle || editingCycle) && (
          <CycleRoutineDialog
            routine={newCycle || editingCycle}
            error={cycleError}
            isEditing={Boolean(editingCycle)}
            onChange={(changes) => {
              if (editingCycle) setEditingCycle((current) => ({ ...current, ...changes }));
              else setNewCycle((current) => ({ ...current, ...changes }));
            }}
            onSave={editingCycle ? saveEditedCycle : saveNewCycle}
          />
        )}
      </Modal>

      {rulesEnabled && selectedModule === 'rules' && (
        <div className="rules-module-content">
        <ActiveRulesSelector
          rules={rules}
          onToggle={toggleRule}
          onNewRule={handleNewRule}
        />

        <form className="rules-ai-create" onSubmit={handleAiPromptSubmit}>
          <label htmlFor="rules-ai-prompt">criar com ia</label>
          <div className="rules-ai-input-row">
            <input
              id="rules-ai-prompt"
              value={aiPrompt}
              onChange={(event) => setAiPrompt(event.target.value)}
              placeholder="ex: me avise para respirar ao iniciar o foco"
            />
            <button type="submit" className="cycle-new-button rules-ai-submit" aria-label="Enviar instrução para criar regra">
              <PaperPlaneTilt size={16} weight="fill" aria-hidden="true" />
            </button>
          </div>
        </form>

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
        <h3 className="models-title recent-rules-title">RECENTE</h3>
        <div className="rules recent-rules">
          {ruleEvents.length === 0 ? (
            <p className="hint">nenhum lembrete disparado ainda.</p>
          ) : ruleEvents.slice(0, 1).map((event) => (
            <article className="rule-prompt rule-event-prompt focus-home-reminder-prompt" key={event.id}>
              <div className="rule-prompt-content">
                <span className="rule-prompt-kicker">
                  aviso 1 de 1
                  {' · '}
                  {event.category || 'Fundação'}
                </span>
                <strong>{String(event.ruleName || 'regra').toLocaleLowerCase('pt-BR')}</strong>
                <p>{event.message || 'A regra foi disparada.'}</p>
              </div>
              <div className="rule-prompt-actions is-dismiss-only">
                <span className="recent-rule-status">
                  {event.status === 'confirmed' ? 'confirmado' : event.status === 'dismissed' ? 'dispensado' : 'exibido'}
                </span>
              </div>
            </article>
          ))}
        </div>
        <DataManagement />
        <NexoAccount />
        </div>
      )}
      {flashcardsEnabled && selectedModule === 'flashcards' && (
        <div id="flashcards-module" className="rules-module-content">
        <FlashcardStudy
          cards={flashcards}
          setCards={setFlashcards}
          decks={flashcardDecks}
          setDecks={setFlashcardDecks}
          studyRequest={studyRequest}
          deckBackRequest={flashcardDeckBackRequest}
          onDeckViewChange={onFlashcardDeckOpenChange}
          newFocusPresentation={newFocusPresentation}
        />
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
        </div>
      )}

      <Modal
        open={modal === 'rule'}
        onClose={handleClose}
        variant={newFocusPresentation === 'drawer' ? 'drawer' : 'default'}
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
