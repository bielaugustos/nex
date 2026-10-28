import React, { useState, useEffect, useMemo, useRef } from 'react';
import '../styles/onboarding31_1.css';
import {
  CaretDown, Microphone, Pause, PencilSimple, Play, NotePencil, Plus, Check, Trash,
} from '@phosphor-icons/react';
import StatCard from '../components/StatCard';
import FocusPlanner from '../components/FocusPlanner.jsx';
import ModeSelector from '../components/ModeSelector';
import RadialFocusTimer from '../components/RadialFocusTimer';
import GoalSelector from '../components/GoalSelector';
import FocusEnvironment from '../components/FocusEnvironment.jsx';
import Modal from '../components/Modal';
import FinishSessionDialog from '../components/FinishSessionDialog';
import NewFocusModal from '../components/NewFocusModal';
import FocusSettingsDialog from '../components/FocusSettingsDialog';
import NewGoalDialog from '../components/NewGoalDialog';
import GoalSettingsDialog from '../components/GoalSettingsDialog';
import SessionHistorySummary from '../components/SessionHistorySummary';
import CycleStepper from '../components/CycleStepper';
import CycleRoutineDialog from '../components/CycleRoutineDialog';
import { useStored } from '../hooks/useStored';
import { createSession } from '../models/session.js';
import { currentStreak, sessionMinutes } from '../lib/analytics.js';
import {
  nextCycleAfterFocus, normalizeNamedRoutine, plannedBreakMinutes, ROUTINE_PRESETS,
} from '../lib/focusCycle.js';
import { useNexo } from '../store/NexoContext.jsx';

const defaultGoals = [
  { name: 'Fundação', color: '#f97316' },
  { name: 'Escrita', color: '#ec4899' },
  { name: 'Estudo', color: '#3b82f6' },
  { name: 'Programação', color: '#8b5cf6' },
];
const modes = ['Foco profundo', 'Leve', 'Estudo', 'Novo'];

const modeDurations = { 'Foco profundo': 1500, Leve: 900, Estudo: 3000 };

function PendingRulePrompt({ pendingRules, goals, acknowledgeRule }) {
  const pendingRule = pendingRules[0];
  if (!pendingRule) return null;

  const ruleColor = goals.find((item) => item.name === pendingRule.category)?.color || '#ff7015';

  return (
    <section className="rule-prompt" role="status" aria-label="Lembrete de hábito">
      <div className="rule-prompt-actions">
        {pendingRule.action === 'checklist' && (
          <button
            type="button"
            className="primary"
            style={{ '--rule-action-color': ruleColor }}
            onClick={() => acknowledgeRule(pendingRule.id, true)}
          >
            Concluído
          </button>
        )}
        <button
          type="button"
          className="primary nexo-welcome-start-button nexo-welcome-neobrutalist-button"
          onClick={() => acknowledgeRule(pendingRule.id)}
        >
          Dispensar
        </button>
      </div>
      <div className="rule-prompt-content">
        <span className="rule-prompt-kicker">
          AVISO 1 DE {pendingRules.length} · {pendingRule.category || 'OBJETIVO'}
        </span>
        <strong>{pendingRule.ruleName}</strong>
        <p>{pendingRule.message}</p>
      </div>
    </section>
  );
}

export default function Focus({ onNotice }) {
  const {
    sessions,
    saveSession,
    focusTimer,
    cycle,
    configureCycle,
    beginBreak,
    endBreak,
    resetRoutineProgress,
    customRoutines,
    saveCustomRoutine,
    deleteCustomRoutine,
    duplicateCustomRoutine,
    startFocusTimer,
    pauseFocusTimer,
    resetFocusTimer,
    setFocusTimerDuration,
    acknowledgeFocusTimerFinish,
    pendingRules,
    dispatchRuleEvent,
    acknowledgeRule,
  } = useNexo();
  const [lastFocusSelection, setLastFocusSelection] = useStored('focus-last-selection', {
    mode: 'Foco profundo',
    goal: 'Fundação',
    focusColor: '#ff7015',
    focusIcon: null,
  });
  const [goal, setGoal] = useState(() => lastFocusSelection?.goal || 'Fundação');
  const [planItems, setPlanItems] = useStored('plan-items', []);
  const [selectedPlanId, setSelectedPlanId] = useState(null);
  const isBreak = cycle.phase === 'break';
  const completionHandled = useRef(false);
  const timerFocusRef = useRef(null);
  const plannedBreakRef = useRef(null);
  const cycleControlsRef = useRef(null);
  const wasBreakRef = useRef(false);
  const [mode, setMode] = useState(() => lastFocusSelection?.mode || 'Foco profundo');
  const [modal, setModal] = useState('');
  const [welcome, setWelcome] = useStored('nexo-focus-onboarding-v1', { status: 'new' });
  const [welcomeName, setWelcomeName] = useState('Conhecer o app');
  const [welcomeMinutes, setWelcomeMinutes] = useState(1);
  const [durationOpen, setDurationOpen] = useState(false);
  const [voiceInputMode, setVoiceInputMode] = useState(false);
  const durationSelectRef = useRef(null);
  const onboardingActive = welcome?.status !== 'done' && welcome?.status !== 'skipped';
  const welcomeSelection = focusTimer.selection?.onboarding === true;
  const [sessionTitle, setSessionTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [rating, setRating] = useState(null);
  const [customModes, setCustomModes] = useStored('focus-modes', []);
  const [customGoals, setCustomGoals] = useStored('focus-goals', []);
  const [newFocusName, setNewFocusName] = useState('');
  const [newFocusDuration, setNewFocusDuration] = useState(25);
  const [newFocusColor, setNewFocusColor] = useState('#8b5cf6');
  const [newFocusIcon, setNewFocusIcon] = useState('target');
  const [newFocusPresentation, setNewFocusPresentation] = useStored('new-focus-presentation', 'modal');
  const [newGoalName, setNewGoalName] = useState('');
  const [newGoalColor, setNewGoalColor] = useState('#06b6d4');
  const [goalCreated, setGoalCreated] = useState(false);
  const [editingRoutine, setEditingRoutine] = useState(null);
  const [routineSaved, setRoutineSaved] = useState(false);
  const [routineError, setRoutineError] = useState('');
  const [cycleExpanded, setCycleExpanded] = useState(false);
  const [routineSelectOpen, setRoutineSelectOpen] = useState(false);
  const routineSelectRef = useRef(null);
  const routine = cycle.routine || ROUTINE_PRESETS.classic;

  useEffect(() => {
    const timer = setInterval(() => setVoiceInputMode((current) => !current), 4800);
    return () => clearInterval(timer);
  }, []);

  const allModes = [...modes.slice(0, -1), ...customModes.map((item) => item.name), 'Novo'];
  const allGoals = [...defaultGoals, ...customGoals];
  const durations = { ...modeDurations, ...Object.fromEntries(customModes.map((item) => [item.name, item.duration])) };
  const colors = Object.fromEntries(customModes.map((item) => [item.name, item.color]));
  const icons = Object.fromEntries(customModes.map((item) => [item.name, item.icon]));
  const sessionSelection = focusTimer.selection;
  const activeMode = sessionSelection?.focusName || mode;
  const activeGoal = sessionSelection?.category || goal;
  const customModeColor = customModes.find((item) => item.name === activeMode)?.color;
  const customModeIcon = customModes.find((item) => item.name === activeMode)?.icon;
  const focusActionColor = sessionSelection?.focusColor
    || customModeColor
    || (activeMode === 'Leve'
    ? '#22c55e'
    : activeMode === 'Estudo'
      ? '#3b82f6'
      : colors[activeMode] || lastFocusSelection?.focusColor || '#ff7015');

  const weeklyAttention = useMemo(() => {
    const weeklyCutoff = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const totalMinutes = sessions
      .filter((session) => session.timestamp >= weeklyCutoff)
      .reduce((total, session) => total + sessionMinutes(session), 0);
    const minutes = Math.floor(totalMinutes);
    if (minutes <= 60) return `${minutes}m`;
    return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
  }, [sessions]);
  const streak = useMemo(() => currentStreak(sessions), [sessions]);
  const isSessionActive = focusTimer.running || focusTimer.paused || focusTimer.elapsed > 0;
  const cycleIsCollapsed = !cycleExpanded;
  const sessionGoalColor = allGoals.find((item) => item.name === activeGoal)?.color || '#ff7015';
  const toggleCycleExpanded = () => {
    setCycleExpanded((expanded) => !expanded);
    requestAnimationFrame(() => {
      cycleControlsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const getRoutineLabel = (preset) => {
    if (preset === 'classic') return 'Clássica · 25 / 5 / 15 (4 focos)';
    if (preset === 'extended') return 'Profunda · 50 / 10 / 20 (3 focos)';
    const custom = customRoutines.find((item) => item.id === preset.slice(7));
    return custom ? `${custom.name} · ${custom.focusMinutes} / ${custom.shortBreakMinutes} / ${custom.longBreakMinutes} (${custom.focusCount} focos)` : '';
  };

  useEffect(() => {
    if (!onboardingActive || welcome?.status !== 'running' || welcomeSelection) return;
    if (!focusTimer.running && !focusTimer.paused && !focusTimer.finished && focusTimer.elapsed === 0) {
      setWelcome({ status: 'new' });
    }
  }, [onboardingActive, welcome?.status, welcomeSelection, focusTimer.running, focusTimer.paused, focusTimer.finished, focusTimer.elapsed, setWelcome]);

  useEffect(() => {
    if (!onboardingActive || !welcomeSelection || welcome?.status === 'running') return;
    if (focusTimer.running || focusTimer.paused || focusTimer.finished || focusTimer.elapsed > 0) {
      setWelcome({ status: 'running' });
    }
  }, [onboardingActive, welcomeSelection, welcome?.status, focusTimer.running, focusTimer.paused, focusTimer.finished, focusTimer.elapsed, setWelcome]);

  useEffect(() => {
    if (!focusTimer.running || !timerFocusRef.current) return;
    timerFocusRef.current.focus({ preventScroll: true });
    timerFocusRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [focusTimer.running]);

  useEffect(() => {
    if (isSessionActive) setCycleExpanded(false);
  }, [isSessionActive]);

  useEffect(() => {
    if (!cycle.enabled) setCycleExpanded(false);
  }, [cycle.enabled]);

  useEffect(() => {
    if (cycle.pendingBreak && !isSessionActive && !isBreak && plannedBreakRef.current) {
      plannedBreakRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [cycle.pendingBreak, isSessionActive, isBreak]);

  useEffect(() => {
    if (wasBreakRef.current && !isBreak && cycleControlsRef.current) {
      cycleControlsRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    wasBreakRef.current = isBreak;
  }, [isBreak]);

  useEffect(() => {
    if (focusTimer.finished && !completionHandled.current) {
      completionHandled.current = true;
      if (isBreak) {
        endBreak('completed');
        onNotice('Descanso concluído. Inicie o próximo foco quando quiser.');
        return;
      }
      setModal('finish');
      const selection = focusTimer.selection;
      dispatchRuleEvent({
        id: `end:${focusTimer.endAt ?? focusTimer.totalDuration}:${selection?.focusId ?? selection?.focusName ?? 'focus'}`,
        type: 'focus_end',
        category: selection?.category || goal,
        focusName: selection?.focusName,
        focusColor: selection?.focusColor,
        focusIcon: selection?.focusIcon,
        goalColor: selection?.goalColor,
      });
      acknowledgeFocusTimerFinish();
    }
    if (!focusTimer.finished && focusTimer.elapsed === 0) completionHandled.current = false;
  }, [focusTimer.finished, acknowledgeFocusTimerFinish, endBreak, isBreak, onNotice, dispatchRuleEvent, goal]);

  const handleModeChange = (m) => {
    if (focusTimer.running || focusTimer.paused || focusTimer.finished || focusTimer.elapsed > 0) return;
    setMode(m);
    if (m) {
      const selectedCustomMode = customModes.find((item) => item.name === m);
      setLastFocusSelection((current) => ({
        ...current,
        mode: m,
        focusColor: selectedCustomMode?.color
          || (m === 'Leve' ? '#22c55e' : m === 'Estudo' ? '#3b82f6' : '#ff7015'),
        focusIcon: selectedCustomMode?.icon || null,
      }));
    }
    if (!focusTimer.running) {
      setFocusTimerDuration(durations[m] || 1500);
    }
  };

  const handleToggle = () => {
    if (isBreak) {
      if (focusTimer.running) pauseFocusTimer();
      else startFocusTimer();
      return;
    }
    if (focusTimer.running) {
      pauseFocusTimer();
    } else {
      if (!focusTimer.paused && !focusTimer.finished && focusTimer.elapsed === 0) {
        dispatchRuleEvent({
          id: `start:${Date.now()}`,
          type: 'focus_start',
          category: goal,
          focusName: mode,
          focusColor: focusActionColor,
          focusIcon: customModes.find((item) => item.name === mode)?.icon || null,
          goalColor: sessionGoalColor,
        });
      }
      startFocusTimer({
        focusName: mode,
        focusId: customModes.find((item) => item.name === mode)?.id ?? null,
        focusColor: focusActionColor,
        focusIcon: customModes.find((item) => item.name === mode)?.icon || null,
        category: goal || 'Fundação',
        goalColor: sessionGoalColor,
        planItemId: planItems.some((item) => item.id === selectedPlanId && !item.completed)
          ? selectedPlanId
          : null,
      });
      if (!mode) setMode('Foco profundo');
    }
  };

  const openFinishDialog = () => {
    if (isBreak) {
      endBreak();
      return;
    }
    if (focusTimer.running) pauseFocusTimer();
    setModal('finish');
  };

  const restart = () => {
    if (isBreak) {
      endBreak();
      return;
    }
    resetFocusTimer(durations[mode] || 1500);
  };

  const endFocusCycle = () => {
    endBreak();
    configureCycle({ enabled: false, completedFocus: 0, pendingBreak: false });
  };

  const startPlannedBreak = () => {
    beginBreak();
    startFocusTimer();
  };

  const createFocus = () => {
    const trimmedName = newFocusName.trim();
    const duration = Number(newFocusDuration);
    if (!trimmedName || duration < 1) return;
    const customMode = {
      id: Date.now(), name: trimmedName, duration: duration * 60, color: newFocusColor, icon: newFocusIcon,
    };
    setCustomModes((items) => [...items, customMode]);
    setMode(trimmedName);
    setLastFocusSelection((current) => ({
      ...current,
      mode: trimmedName,
      focusColor: newFocusColor,
      focusIcon: newFocusIcon,
    }));
    setFocusTimerDuration(duration * 60);
    setNewFocusName('');
    setNewFocusDuration(25);
    setNewFocusColor('#8b5cf6');
    setNewFocusIcon('target');
  };

  const createGoal = () => {
    const trimmedName = newGoalName.trim();
    if (!trimmedName) return;
    const newGoal = { id: Date.now(), name: trimmedName, color: newGoalColor };
    setCustomGoals((items) => [...items, newGoal]);
    setGoal(trimmedName);
    setLastFocusSelection((current) => ({ ...current, goal: trimmedName }));
    setNewGoalName('');
    setNewGoalColor('#06b6d4');
    setGoalCreated(true);
    window.setTimeout(() => {
      setGoalCreated(false);
      setModal('');
    }, 1100);
  };

  const saveRoutine = () => {
    try {
      const normalized = normalizeNamedRoutine(editingRoutine);
      const saved = saveCustomRoutine({ ...normalized, id: editingRoutine.id });
      if (cycle.preset === `custom:${saved.id}`) {
        configureCycle({ routine: saved, completedFocus: 0, pendingBreak: false });
        setFocusTimerDuration(saved.focusMinutes * 60);
      } else if (!editingRoutine.id) {
        configureCycle({
          preset: `custom:${saved.id}`,
          routine: saved,
          completedFocus: 0,
          pendingBreak: false,
        });
        setFocusTimerDuration(saved.focusMinutes * 60);
      }
      setRoutineError('');
      setRoutineSaved(true);
      window.setTimeout(() => {
        setRoutineSaved(false);
        setEditingRoutine(null);
      }, 1100);
    } catch (error) {
      setRoutineError(error.message);
    }
  };

  const beginWelcome = () => {
    const trimmed = welcomeName.trim();
    const mins = Number(welcomeMinutes);
    if (!trimmed || !Number.isInteger(mins) || mins < 1 || mins > 60) return;
    if (focusTimer.finished || cycle.phase === 'break') return;
    resetFocusTimer(mins * 60);
    setWelcome({ status: 'starting', name: trimmed, minutes: mins });
  };

  useEffect(() => {
    if (welcome?.status !== 'starting') return;
    if (focusTimer.totalDuration !== welcome.minutes * 60) return;
    if (focusTimer.running || focusTimer.paused || focusTimer.finished || focusTimer.elapsed > 0) return;
    const name = welcome.name;
    startFocusTimer({
      onboarding: true,
      focusName: name,
      focusColor: '#f97316',
      category: goal || 'Fundação',
      goalColor: sessionGoalColor,
      sessionId: globalThis.crypto?.randomUUID?.() || `welcome-${Date.now()}`,
    });
    setSessionTitle(name);
    setWelcome({ status: 'running' });
    dispatchRuleEvent({
      id: `start:welcome:${Date.now()}`,
      type: 'focus_start',
      category: goal || 'Fundação',
      focusName: name,
      focusColor: '#f97316',
      goalColor: sessionGoalColor,
    });
  }, [welcome?.status, welcome?.name, welcome?.minutes, focusTimer.totalDuration,
    focusTimer.running, focusTimer.paused, focusTimer.finished, focusTimer.elapsed,
    startFocusTimer, dispatchRuleEvent, goal, sessionGoalColor, setWelcome]);

  const skipWelcome = () => {
    if (welcome?.status === 'running') return;
    setWelcome({ status: 'skipped' });
  };

  useEffect(() => {
    if (!durationOpen) return undefined;
    const closeOnOutsidePress = (event) => {
      if (!durationSelectRef.current?.contains(event.target)) setDurationOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setDurationOpen(false);
    };
    document.addEventListener('pointerdown', closeOnOutsidePress);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsidePress);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [durationOpen]);

  useEffect(() => {
    if (!routineSelectOpen) return undefined;
    const closeOnOutsidePress = (event) => {
      if (!routineSelectRef.current?.contains(event.target)) setRoutineSelectOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setRoutineSelectOpen(false);
    };
    document.addEventListener('pointerdown', closeOnOutsidePress);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsidePress);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [routineSelectOpen]);

  const complete = () => {
    if (onboardingActive && welcomeSelection && rating == null) return;
    const actualSeconds = Math.max(0, Math.min(focusTimer.totalDuration, focusTimer.elapsed));
    const selection = focusTimer.selection;
    const selectedMode = selection?.focusName || activeMode;
    const selectedGoal = selection?.category || activeGoal || 'Fundação';
    const session = createSession({
      timestamp: Date.now(),
      title: sessionTitle || (selectedGoal ? `Sessão de ${selectedGoal}` : 'Nova sessão'),
      category: selectedGoal,
      focusName: selectedMode,
      focusId: selection?.focusId ?? null,
      focusColor: selection?.focusColor || focusActionColor,
      focusIcon: selection?.focusIcon || customModeIcon || null,
      goalColor: selection?.goalColor || sessionGoalColor,
      actualSeconds,
      allowedCategories: customGoals.map((item) => item.name),
      note: notes || '',
      rating,
      planItemId: selection?.planItemId || null,
    });
    saveSession(onboardingActive && welcomeSelection ? { ...session, onboarding: true } : session);
    if (onboardingActive && welcomeSelection) setWelcome({ status: 'done' });
    setLastFocusSelection({
      mode: selectedMode,
      goal: selectedGoal,
      focusColor: selection?.focusColor || focusActionColor,
      focusIcon: selection?.focusIcon || customModeIcon || null,
    });
    if (cycle.enabled && actualSeconds > 0) {
      configureCycle(nextCycleAfterFocus(cycle, actualSeconds));
    }
    resetFocusTimer(durations[mode] || 1500);
    setModal('');
    setNotes('');
    setSessionTitle('');
    setRating(null);
    onNotice({ title: 'Sessão salva em Notas', message: 'Sessão salva em Notas' });
  };

  const discard = () => {
    if (onboardingActive && welcomeSelection) {
      setWelcome({ status: 'new' });
    }
    setModal('');
    resetFocusTimer(durations[mode] || 1500);
    setRating(null);
  };

  return (
    <>
      {onboardingActive && (
        <div className="nexo-welcome-shell">
          <section className="nexo-welcome" aria-label="Primeira experiência de foco">
            <div className="nexo-welcome-kicker">NEXO · PRIMEIROS PASSOS</div>
            {welcome?.status === 'starting' ? (
              <p role="status">Preparando sua primeira sessão…</p>
            ) : welcome?.status !== 'running' ? (
              <>
                <h1>Um minuto pode ser o começo.</h1>
                <p>O app conecta suas sessões, regras, notas e oportunidades. Comece com uma atividade real, depois você verá seu progresso no painel.</p>
                <form className="nexo-welcome-form" onSubmit={(event) => { event.preventDefault(); beginWelcome(); }}>
                  <label htmlFor="nexo-welcome-app">O que você quer realizar?</label>
                  <input
                    id="nexo-welcome-app"
                    className="nexo-welcome-neobrutalist-input"
                    maxLength={90}
                    value={welcomeName}
                    onChange={(event) => setWelcomeName(event.target.value)}
                    required
                    autoComplete="off"
                    placeholder="Conhecer o aplicativo"
                    aria-label="Conhecer o aplicativo"
                  />
                  <label htmlFor="nexo-welcome-minutes">Duração da primeira sessão</label>
                  <div
                    ref={durationSelectRef}
                    className={`nexo-welcome-select${durationOpen ? ' is-open' : ''}`}
                  >
                    <button
                      id="nexo-welcome-minutes"
                      className="nexo-welcome-select-trigger"
                      type="button"
                      aria-haspopup="listbox"
                      aria-expanded={durationOpen}
                      onClick={() => setDurationOpen((open) => !open)}
                    >
                      {welcomeMinutes === 1
                        ? '1 minuto · experimentar'
                        : welcomeMinutes === 5
                          ? '5 minutos · começar com calma'
                          : '25 minutos · concentração completa'}
                    </button>
                    <div
                      className={`nexo-welcome-select-menu${durationOpen ? ' is-visible' : ''}`}
                      role="listbox"
                      aria-labelledby="nexo-welcome-minutes"
                      aria-hidden={!durationOpen}
                      inert={!durationOpen ? '' : undefined}
                    >
                      {[
                        [1, '1 minuto · experimentar'],
                        [5, '5 minutos · começar com calma'],
                        [25, '25 minutos · concentração completa'],
                      ].map(([value, label]) => (
                        <button
                          key={value}
                          type="button"
                          role="option"
                          aria-selected={welcomeMinutes === value}
                          tabIndex={durationOpen ? 0 : -1}
                          className={welcomeMinutes === value ? 'is-selected' : ''}
                          onClick={() => {
                            setWelcomeMinutes(value);
                            setDurationOpen(false);
                          }}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <details className="nexo-welcome-accordion">
                    <summary>Como funciona a primeira sessão?</summary>
                    <div className="nexo-welcome-accordion-content">
                      <p>Escolha uma duração, inicie o foco e registre como foi sua experiência ao terminar.</p>
                      <p>Seu registro fica salvo no aplicativo para acompanhar seu progresso depois.</p>
                    </div>
                  </details>
                  <button
                    type="submit"
                    className="primary nexo-welcome-start-button nexo-welcome-neobrutalist-button"
                    disabled={!welcomeName.trim()}
                    aria-label="Iniciar primeira sessão"
                  >
                    Iniciar primeira sessão
                    <span className="nexo-welcome-neobrutalist-icon nexo-welcome-neobrutalist-icon-small">
                      <Play size={11} aria-hidden="true" />
                    </span>
                  </button>
                </form>
                <button type="button" className="nexo-welcome-skip" onClick={skipWelcome}>Pular introdução e abrir o aplicativo</button>
              </>
            ) : (
              <>
                <h1>Seu primeiro foco está em andamento.</h1>
                <p>Você está praticando uma sessão real. Ao concluir, avalie sua experiência para desbloquear o painel de Foco.</p>
                <div className="nexo-welcome-timer">
                  <RadialFocusTimer
                    seconds={focusTimer.seconds}
                    totalDuration={focusTimer.totalDuration}
                    elapsed={focusTimer.elapsed}
                    endAt={focusTimer.endAt}
                    running={focusTimer.running}
                    paused={focusTimer.paused}
                    completed={focusTimer.finished || (focusTimer.seconds === 0 && focusTimer.elapsed > 0)}
                  />
                </div>
                <strong>
                  {(focusTimer.selection?.focusName || welcomeName) === 'Conhecer o NEXO'
                    ? 'Conhecer o app'
                    : (focusTimer.selection?.focusName || welcomeName)}
                </strong>
                <div className="nexo-welcome-controls">
                  {focusTimer.finished ? (
                    <button className="primary" type="button" onClick={() => setModal('finish')}>Avaliar minha primeira sessão</button>
                  ) : (
                    <>
                      <button className="primary nexo-welcome-start-button nexo-welcome-neobrutalist-button" type="button" onClick={() => focusTimer.running ? pauseFocusTimer() : startFocusTimer()}>
                        {focusTimer.running ? 'Pausar sessão' : 'Retomar sessão'}
                      </button>
                      <button className="secondary" type="button" onClick={openFinishDialog}>Finalizar e avaliar</button>
                    </>
                  )}
                </div>
                <small>O cronômetro usa um horário real e continua após recarregar a página. Mantendo as notificações ativadas o aplicativo salva seu registro customizado e envia avisos com o app fechado seja qual for o dispositivo.</small>
              </>
            )}
          </section>
        </div>
      )}
      {!onboardingActive && <>
      {modal !== 'finish' && !isBreak && (
        <PendingRulePrompt
          pendingRules={pendingRules}
          goals={allGoals}
          acknowledgeRule={acknowledgeRule}
        />
      )}
      {!isSessionActive && !isBreak && (
        <label
          className="focus-coming-soon-input"
          onClick={() => onNotice({
            title: 'Em desenvolvimento',
            message: 'Em desenvolvimento',
          })}
        >
          <input
            type="text"
            placeholder="Digite ou fale para criar algo"
            readOnly
            aria-label="Digite ou fale para criar algo"
          />
          <span className={`focus-coming-soon-icon${voiceInputMode ? ' is-voice' : ''}`} aria-hidden="true">
            <PencilSimple size={15} />
            <Microphone size={15} />
          </span>
        </label>
      )}
      <div
        ref={timerFocusRef}
        className={`focus-timer-focus${isSessionActive ? ' is-active' : ''}`}
        tabIndex={-1}
        aria-label="Temporizador de foco"
        hidden={!isSessionActive}
      >
        <RadialFocusTimer
          seconds={focusTimer.seconds}
          totalDuration={focusTimer.totalDuration}
          elapsed={focusTimer.elapsed}
          endAt={focusTimer.endAt}
          running={focusTimer.running}
          paused={focusTimer.paused}
          completed={focusTimer.finished || (focusTimer.seconds === 0 && focusTimer.elapsed > 0)}
        />
      </div>

      <section className="focus-action-widget" aria-label="Iniciar foco e histórico">
        <div className="focus-start-row">
          <button
            className="primary start"
            style={{ '--focus-action-color': focusActionColor, '--focus-action-icon-color': focusActionColor }}
            onClick={handleToggle}
          >
            {focusTimer.running ? (
              <React.Fragment>
                {isBreak ? 'Pausar descanso' : 'Pausar Sessão'} <span className="start-icon"><Pause size={19} /></span>
              </React.Fragment>
            ) : focusTimer.paused ? (
              <React.Fragment>
                {isBreak ? 'Retomar descanso' : 'Retomar Sessão'} <span className="start-icon"><Play size={19} /></span>
              </React.Fragment>
            ) : (
              <React.Fragment>
                Iniciar Sessão <span className="start-icon"><Play size={19} /></span>
              </React.Fragment>
            )}
          </button>
        </div>
        <SessionHistorySummary sessions={sessions} goals={allGoals} />
        <div className="focus-widget-ghosts" aria-hidden="true">
          <span /><span /><span /><span /><span />
        </div>
      </section>

      {(focusTimer.running || focusTimer.paused) && !isBreak && (
        <button
          className="primary start register-session"
          style={{ '--focus-action-color': focusActionColor, '--focus-action-icon-color': focusActionColor }}
          onClick={openFinishDialog}
        >
          Registrar sessão <span className="start-icon"><NotePencil size={19} /></span>
        </button>
      )}

      {isSessionActive && !isBreak && (
        <button className="link-center" onClick={restart}>
          Reiniciar sessão
        </button>
      )}

      {(!isSessionActive || cycle.enabled) && !(isBreak && isSessionActive) && (
        <section
          ref={cycleControlsRef}
          className={`cycle-controls${cycleIsCollapsed ? ' is-collapsed' : ''}${isBreak ? ' is-break' : ''}`}
          aria-label="Ciclos"
        >
        <div className="cycle-controls-toggle">
          <span>
            Ciclos
            {cycle.enabled
              ? ` · ${routine.name || routine.label || 'Rotina'} · ${cycle.completedFocus || 0}/${routine.focusCount}`
              : ' · Desativados'}
          </span>
          <div className="cycle-controls-actions">
            {!isBreak && (
              <button
                type="button"
                className="cycle-dropdown-toggle"
                aria-label={cycleIsCollapsed ? 'Expandir configurações de ciclos' : 'Recolher configurações de ciclos'}
                aria-expanded={!cycleIsCollapsed}
                aria-controls="nexo-cycle-details"
                onClick={toggleCycleExpanded}
              >
                <CaretDown size={17} weight="bold" />
              </button>
            )}
            {!isSessionActive ? (
              <label className="cycle-toggle-label">
                <input
                  className="cycle-toggle-input"
                  type="checkbox"
                  checked={cycle.enabled}
                  disabled={isBreak}
                  onChange={(event) => {
                    const enabled = event.target.checked;
                    configureCycle({
                      enabled,
                      ...(enabled
                        ? {
                          routine,
                          preset: cycle.preset || 'classic',
                        }
                        : {}),
                    });
                    if (enabled) {
                      setFocusTimerDuration((cycle.routine?.focusMinutes || 25) * 60);
                      setCycleExpanded(true);
                    }
                  }}
                />
                <span className="cycle-toggle" aria-hidden="true">
                  <span />
                </span>
              </label>
            ) : null}
          </div>
        </div>
        {cycle.enabled && !isBreak && (
          <div
            id="nexo-cycle-details"
            className="cycle-controls-content"
            aria-hidden={cycleIsCollapsed}
            inert={cycleIsCollapsed ? '' : undefined}
          >
            <label className="cycle-model-field">
              Modelo de rotina
              <div
                ref={routineSelectRef}
                className={`nexo-welcome-select${routineSelectOpen ? ' is-open' : ''}`}
              >
                <button
                  className="nexo-welcome-select-trigger"
                  type="button"
                  aria-haspopup="listbox"
                  aria-expanded={routineSelectOpen}
                  disabled={isSessionActive || cycle.pendingBreak}
                  onClick={() => setRoutineSelectOpen((open) => !open)}
                >
                  {getRoutineLabel(cycle.preset || 'classic')}
                </button>
                <div
                  className={`nexo-welcome-select-menu${routineSelectOpen ? ' is-visible' : ''}`}
                  role="listbox"
                  aria-labelledby="routine-selector"
                >
                  {(() => {
                    const currentCustomId = (cycle.preset || '').startsWith('custom:') ? (cycle.preset || '').slice(7) : null;
                    const currentCustomRoutine = currentCustomId ? customRoutines.find((item) => item.id === currentCustomId) : null;
                    const options = [
                      { value: 'classic', label: 'Clássica · 25 / 5 / 15 (4 focos)' },
                      { value: 'extended', label: 'Profunda · 50 / 10 / 20 (3 focos)' },
                    ];
                    if (currentCustomRoutine) {
                      options.push({
                        value: `custom:${currentCustomRoutine.id}`,
                        label: `${currentCustomRoutine.name} · ${currentCustomRoutine.focusMinutes} / ${currentCustomRoutine.shortBreakMinutes} / ${currentCustomRoutine.longBreakMinutes} (${currentCustomRoutine.focusCount} focos)`,
                      });
                    }
                    return options;
                  })().map(({ value, label }) => (
                    <button
                      key={value}
                      type="button"
                      role="option"
                      aria-selected={value === (cycle.preset || 'classic')}
                      className={value === (cycle.preset || 'classic') ? 'is-selected' : ''}
                      tabIndex={-1}
                      onClick={() => {
                        const preset = value;
                        const chosen = preset.startsWith('custom:')
                          ? customRoutines.find((item) => item.id === preset.slice(7))
                          : ROUTINE_PRESETS[preset];
                        if (!chosen) return;
                        configureCycle({
                          preset,
                          routine: chosen,
                          completedFocus: 0,
                          pendingBreak: false,
                        });
                        setFocusTimerDuration(chosen.focusMinutes * 60);
                        setRoutineSelectOpen(false);
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </label>
            <div className="cycle-routine-actions">
              <button
                type="button"
                className="primary nexo-welcome-neobrutalist-button"
                disabled={isSessionActive || cycle.pendingBreak}
                onClick={() => {
                  setRoutineError('');
                  setEditingRoutine({
                    name: '',
                    focusMinutes: 25,
                    shortBreakMinutes: 5,
                    longBreakMinutes: 15,
                    focusCount: 4,
                  });
                }}
              >
                Nova rotina
                <span className="nexo-welcome-neobrutalist-icon nexo-welcome-neobrutalist-icon-small">
                  <Plus size={11} aria-hidden="true" />
                </span>
              </button>
              {cycle.preset?.startsWith('custom:') && (
                <>
                  <button
                    type="button"
                    className="primary nexo-welcome-neobrutalist-button cycle-delete-routine-button"
                    disabled={isSessionActive || cycle.pendingBreak}
                    onClick={() => {
                      if (window.confirm('Excluir esta rotina personalizada?')) {
                        deleteCustomRoutine(cycle.preset.slice(7));
                      }
                    }}
                  >
                    Excluir rotina
                    <span className="nexo-welcome-neobrutalist-icon nexo-welcome-neobrutalist-icon-small">
                      <Trash size={11} aria-hidden="true" />
                    </span>
                  </button>
                </>
              )}
            </div>
            <section className="cycle-routine-library" aria-label="Biblioteca de rotinas">
              <div className="cycle-routine-library-heading">
                <strong>Biblioteca de rotinas</strong>
                <span>{customRoutines.length}</span>
              </div>
              {customRoutines.length === 0 ? (
                <p className="cycle-routine-empty">Você ainda não criou rotinas personalizadas.</p>
              ) : (
                <div className="cycle-routine-list">
                  {customRoutines.map((item) => (
                    <article className="cycle-routine-card" key={item.id}>
                      <div className="cycle-routine-card-heading">
                        <strong>{item.name}</strong>
                        {cycle.preset === `custom:${item.id}` && (
                          <span className="cycle-routine-in-use" aria-label="Em uso" title="Em uso" />
                        )}
                      </div>
                      <p>
                        {item.focusMinutes} min foco · {item.shortBreakMinutes} min pausa curta ·{' '}
                        {item.longBreakMinutes} min pausa longa · {item.focusCount} focos
                      </p>
                      <div className="cycle-routine-card-actions">
                        <button
                          type="button"
                          className="primary nexo-welcome-neobrutalist-button cycle-library-use-button"
                          disabled={isSessionActive || cycle.pendingBreak}
                          onClick={() => {
                            configureCycle({
                              preset: `custom:${item.id}`,
                              routine: item,
                              completedFocus: 0,
                              pendingBreak: false,
                            });
                            setFocusTimerDuration(item.focusMinutes * 60);
                          }}
                        >
                          Usar
                        </button>
                        <button
                          type="button"
                          className="primary nexo-welcome-neobrutalist-button cycle-library-use-button"
                          disabled={isSessionActive || cycle.pendingBreak}
                          onClick={() => {
                            setRoutineError('');
                            setEditingRoutine({ ...item });
                          }}
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          className="primary nexo-welcome-neobrutalist-button cycle-library-use-button"
                          disabled={isSessionActive || cycle.pendingBreak}
                          onClick={() => {
                            try {
                              duplicateCustomRoutine(item.id);
                              setRoutineError('');
                            } catch (error) {
                              setRoutineError(error.message);
                            }
                          }}
                        >
                          Duplicar
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
              {routineError && !editingRoutine && (
                <p className="cycle-routine-error" role="alert">{routineError}</p>
              )}
            </section>
            <CycleStepper
              value={routine.focusCount}
              completed={cycle.completedFocus || 0}
              dots={routine.focusCount}
              disabled={isSessionActive || cycle.pendingBreak}
            />
            {cycle.pendingBreak && !isSessionActive && (
              <p className="cycle-next-break">
                Próximo descanso: <strong>{plannedBreakMinutes(cycle)} min</strong>
              </p>
            )}
            {!isSessionActive && !cycle.pendingBreak && (cycle.completedFocus || 0) > 0 && (
              <button type="button" className="secondary cycle-reset-button" onClick={resetRoutineProgress}>
                Reiniciar contagem da rotina
              </button>
            )}
          </div>
        )}
        {isBreak && <p className="cycle-break-message">Descanso em andamento. Você decide quando iniciar o próximo foco.</p>}
        </section>
      )}

      {cycle.enabled && !isBreak && !isSessionActive && cycle.pendingBreak && (
        <button
          ref={plannedBreakRef}
          type="button"
          className="primary cycle-break-start"
          onClick={startPlannedBreak}
        >
          Iniciar descanso planejado
        </button>
      )}

      {isBreak && (
        <section className="cycle-break-panel" aria-label="Controles do descanso">
          <p>Descanso em andamento.</p>
          <div className="cycle-break-actions">
            <button
              type="button"
              className="primary nexo-welcome-neobrutalist-button cycle-library-use-button cycle-break-control"
              onClick={endBreak}
            >
              Parar descanso
            </button>
            <button
              type="button"
              className="primary nexo-welcome-neobrutalist-button cycle-library-use-button cycle-break-control"
              onClick={endFocusCycle}
            >
              Encerrar ciclo
            </button>
          </div>
        </section>
      )}

      <div hidden={isSessionActive}>
        <FocusPlanner
          items={planItems}
          setItems={setPlanItems}
          sessions={sessions}
          selectedId={selectedPlanId}
          setSelectedId={setSelectedPlanId}
          disabled={isSessionActive || isBreak}
        />
      </div>

      <div
        className={`focus-immersive-content${isSessionActive ? ' is-immersive' : ''}`}
        aria-hidden={isSessionActive}
      >
        <div className="focus-modes">
          <ModeSelector
            modes={allModes}
            mode={activeMode}
            onModeChange={handleModeChange}
            onNewMode={() => setModal('new-focus')}
            onManageModes={() => setModal('focus-settings')}
            modeColors={colors}
            modeIcons={icons}
            durations={durations}
          />
        </div>

        <GoalSelector
          goals={allGoals}
          goal={activeGoal}
          onSelect={(nextGoal) => {
            setGoal(nextGoal);
            if (nextGoal) {
              setLastFocusSelection((current) => ({ ...current, goal: nextGoal }));
            }
          }}
          onNewGoal={() => setModal('new-goal')}
          onManageGoals={() => setModal('goal-settings')}
        />

        <div className="stats">
          <StatCard label="Hoje" value={weeklyAttention} />
          <StatCard label="Sequência" value={streak} unit=" dias" />
        </div>

        {focusTimer.elapsed > 0 && !focusTimer.running && !focusTimer.paused && (
          <button className="link-center" onClick={() => setModal('finish')}>
            Finalizar e registrar sessão
          </button>
        )}
      </div>

      <div hidden={isSessionActive}>
        <FocusEnvironment />
      </div>
      </>}

      <Modal
        open={modal === 'finish'}
        title="Registrar sessão"
        onClose={discard}
        variant="drawer"
        closeIcon="caret"
        onboardingClose={onboardingActive && welcomeSelection}
      >
        <PendingRulePrompt
          pendingRules={pendingRules}
          goals={allGoals}
          acknowledgeRule={acknowledgeRule}
        />
        <FinishSessionDialog
          elapsed={focusTimer.elapsed}
          goal={activeGoal}
          goalColor={sessionGoalColor}
          mode={activeMode || 'Foco profundo'}
          title={sessionTitle}
          onTitleChange={setSessionTitle}
          notes={notes}
          onNotesChange={setNotes}
          rating={rating}
          onRatingChange={setRating}
          onSave={complete}
          onDiscard={discard}
          requireRating={onboardingActive && welcomeSelection}
        />
      </Modal>
      <NewFocusModal
        open={modal === 'new-focus'}
        onClose={() => setModal('')}
        presentation={newFocusPresentation === 'drawer' ? 'drawer' : 'modal'}
        name={newFocusName}
        duration={newFocusDuration}
        color={newFocusColor}
        icon={newFocusIcon}
        onNameChange={setNewFocusName}
        onDurationChange={setNewFocusDuration}
        onColorChange={setNewFocusColor}
        onIconChange={setNewFocusIcon}
        onSave={createFocus}
      />
      <Modal
        open={modal === 'focus-settings'}
        onClose={() => setModal('')}
        variant={newFocusPresentation === 'drawer' ? 'drawer' : 'default'}
        closeIcon="caret"
        className="focus-settings-modal"
      >
        <FocusSettingsDialog
          modes={customModes}
          newFocusPresentation={newFocusPresentation === 'drawer' ? 'drawer' : 'modal'}
          onNewFocusPresentationChange={setNewFocusPresentation}
          onSave={(updatedModes) => {
            const previousMode = customModes.find((item) => item.name === mode);
            setCustomModes(updatedModes);
            const renamedMode = previousMode && updatedModes.find((item) => item.id === previousMode.id);
            if (renamedMode && renamedMode.name !== mode) {
              setMode(renamedMode.name);
              setFocusTimerDuration(renamedMode.duration);
            } else if (mode && !updatedModes.some((item) => item.name === mode) && !modes.includes(mode)) {
              setMode('Foco profundo');
              setFocusTimerDuration(modeDurations['Foco profundo']);
            }
          }}
          onClose={() => setModal('')}
        />
      </Modal>
      <Modal
        open={modal === 'new-goal'}
        onClose={() => { setGoalCreated(false); setModal(''); }}
        variant={newFocusPresentation === 'drawer' ? 'drawer' : 'default'}
        closeIcon="caret"
        className="goal-create-modal"
      >
        {goalCreated ? (
          <div className="new-focus-success focus-settings-success" role="status" aria-live="polite">
            <span><Check size={30} weight="bold" aria-hidden="true" /></span>
            <strong>Objetivo criado</strong>
          </div>
        ) : (
          <NewGoalDialog
            name={newGoalName}
            color={newGoalColor}
            onNameChange={setNewGoalName}
            onColorChange={setNewGoalColor}
            onSave={createGoal}
          />
        )}
      </Modal>
      <Modal
        open={modal === 'goal-settings'}
        onClose={() => setModal('')}
        variant={newFocusPresentation === 'drawer' ? 'drawer' : 'default'}
        closeIcon="caret"
        className="focus-settings-modal goal-settings-modal"
      >
        <GoalSettingsDialog
          goals={customGoals}
          onSave={(updatedGoals) => {
            setCustomGoals(updatedGoals);
            if (goal && !defaultGoals.some((item) => item.name === goal) && !updatedGoals.some((item) => item.name === goal)) {
              setGoal(null);
            }
          }}
          onClose={() => setModal('')}
        />
      </Modal>
      <Modal
        open={Boolean(editingRoutine)}
        onClose={() => {
          setRoutineSaved(false);
          setEditingRoutine(null);
        }}
        variant={newFocusPresentation === 'drawer' ? 'drawer' : 'default'}
        closeIcon="caret"
        className="focus-settings-modal cycle-routine-modal"
      >
        {routineSaved ? (
          <div className="new-focus-success focus-settings-success" role="status" aria-live="polite">
            <span><Check size={30} weight="bold" aria-hidden="true" /></span>
            <strong>{editingRoutine?.id ? 'Rotina editada' : 'Rotina criada'}</strong>
          </div>
        ) : editingRoutine && (
          <CycleRoutineDialog
            routine={editingRoutine}
            error={routineError}
            onChange={(changes) => setEditingRoutine((current) => ({ ...current, ...changes }))}
            onSave={saveRoutine}
            onClose={() => setEditingRoutine(null)}
          />
        )}
      </Modal>
    </>
  );
}
