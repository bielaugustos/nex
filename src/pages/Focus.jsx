import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import '../styles/onboarding31_1.css';
import {
  ArrowCounterClockwise, ArrowRight, Coffee, Microphone, Pause, PencilSimple, Play, Stop, NotePencil, Plus, Check, Trash,
} from '@phosphor-icons/react';
import RadialFocusTimer from '../components/RadialFocusTimer';
import Modal from '../components/Modal';
import FinishSessionDialog from '../components/FinishSessionDialog';
import NewFocusModal from '../components/NewFocusModal';
import FocusSettingsDialog from '../components/FocusSettingsDialog';
import NewGoalDialog from '../components/NewGoalDialog';
import GoalSettingsDialog from '../components/GoalSettingsDialog';
import CycleHistorySummary from '../components/CycleHistorySummary';
import CycleStepper from '../components/CycleStepper';
import CycleRoutineDialog from '../components/CycleRoutineDialog';
import FocusPagination from '../components/FocusPagination.jsx';
import FocusHome from '../components/FocusHome.jsx';
import FocusLinks from '../components/FocusLinks.jsx';
import WaveDivider from '../components/WaveDivider.jsx';
import { useStored } from '../hooks/useStored';
import { createSession } from '../models/session.js';
import { localDate } from '../models/plan.js';
import { applyReadingProgress, extractReadingProgress } from '../lib/readingProgress.js';
import { hasPendingFocusCompletion } from '../lib/focusClock.js';
import {
  nextCycleAfterFocus, normalizeNamedRoutine, plannedBreakMinutes, ROUTINE_PRESETS,
} from '../lib/focusCycle.js';
import { useNexo } from '../store/NexoContext.jsx';

const defaultGoals = [
  { name: 'Fundação', color: '#f97316' },
];
const normalizeGoalName = (name) => String(name || '').trim().toLocaleLowerCase('pt-BR');
const modes = ['Foco profundo', 'Leve', 'Estudo', 'Novo'];
const modeColors = {
  'Foco profundo': '#f97316',
  Leve: '#22c55e',
  Estudo: '#3b82f6',
};

const welcomeDurationOptions = [
  { seconds: 30, label: '30 segundos · experimentar' },
  { seconds: 10, label: '10 segundos · começar com calma' },
  { seconds: 3, label: '3 segundos · testar rapidamente' },
];
const modeDurations = { 'Foco profundo': 1500, Leve: 900, Estudo: 3000 };
const cyclePresetKeys = ['classic', 'extended', 'regular'];
const formatRoutineSummary = (routine) => (
  `${routine.focusMinutes}min foco · ${routine.shortBreakMinutes}min pausa curta · ${
    routine.longBreakMinutes ? `${routine.longBreakMinutes}min pausa longa` : 'sem pausa longa'
  }`
);

function PendingRulePrompt({ pendingRules, goals, acknowledgeRule }) {
  const pendingRule = pendingRules[0];
  if (!pendingRule) return null;

  const ruleColor = goals.find((item) => item.name === pendingRule.category)?.color || '#ff7015';

  return (
    <section className="rule-prompt rule-event-prompt" role="status" aria-label="Lembrete de hábito">
      <div className="rule-prompt-actions is-dismiss-only">
        <button
          type="button"
          className={`primary start-play-button focus-play-button reminder-done-button${pendingRule.action === 'checklist' ? ' is-confirmation' : ''}`}
          style={{ '--rule-action-color': ruleColor }}
          onClick={() => acknowledgeRule(pendingRule.id, pendingRule.action === 'checklist')}
          aria-label={pendingRule.action === 'checklist' ? 'Confirmar aviso' : 'Dispensar aviso'}
        >
          <Check size={18} weight="bold" aria-hidden="true" />
        </button>
      </div>
      <div className="rule-prompt-content">
        <span className="rule-prompt-kicker">
          aviso 1 de {pendingRules.length} · {pendingRule.category || 'objetivo'}
        </span>
        <strong>{pendingRule.ruleName}</strong>
        <p>{pendingRule.message}</p>
      </div>
    </section>
  );
}

export default function Focus({
  onNotice, navigate, planStartRequest = null, addRequest = null, onOnboardingChange,
  organizationView = '', onOrganizationViewChange,
}) {
  const {
    sessions,
    saveSession,
    focusTimer,
    cycle,
    cycleHistory,
    configureCycle,
    resetCycleHistory,
    beginBreak,
    endBreak,
    resetRoutineProgress,
    customRoutines,
    saveCustomRoutine,
    deleteCustomRoutine,
    startFocusTimer,
    pauseFocusTimer,
    resetFocusTimer,
    setFocusTimerDuration,
    pendingRules,
    dispatchRuleEvent,
    acknowledgeRule,
    ruleEvents,
    removeRuleEvent,
    clearRuleEvents,
  } = useNexo();
  const [lastFocusSelection, setLastFocusSelection] = useStored('focus-last-selection', {
    mode: 'Foco profundo',
    goal: 'Fundação',
    focusColor: '#ff7015',
    focusIcon: null,
  });
  const [goal, setGoal] = useState(() => lastFocusSelection?.goal || 'Fundação');
  const [planItems, setPlanItems] = useStored('plan-items', []);
  const [selectedPlanIds, setSelectedPlanIds] = useState([]);
  const [askCompleteId, setAskCompleteId] = useState(null);
  const [pendingPlanStart, setPendingPlanStart] = useState(null);
  const isBreak = cycle.phase === 'break';
  const completionHandled = useRef(false);
  const timerFocusRef = useRef(null);
  const plannedBreakRef = useRef(null);
  const cycleControlsRef = useRef(null);
  const cycleModeSectionRef = useRef(null);
  const wasBreakRef = useRef(false);
  const [mode, setMode] = useState(() => lastFocusSelection?.mode || 'Foco profundo');
  const [modal, setModal] = useState('');
  const handledAddRequest = useRef(0);

  useEffect(() => {
    if (addRequest?.target !== 'Foco' || addRequest.nonce <= handledAddRequest.current) return;
    handledAddRequest.current = addRequest.nonce;
    setModal('new-focus');
  }, [addRequest]);
  const [focusSettingsSaved, setFocusSettingsSaved] = useState(false);
  const [goalSettingsSaved, setGoalSettingsSaved] = useState(false);
  const [welcome, setWelcome] = useStored('nexo-focus-onboarding-v1', { status: 'new' });
  const [dailyGoalConfirmed] = useStored('focus-daily-goal-confirmed', false);
  const [welcomeName, setWelcomeName] = useState('');
  const [welcomeSeconds, setWelcomeSeconds] = useState(30);
  const welcomeFinished = welcome?.status === 'done' || welcome?.status === 'skipped';
  const [focusContentRevealed, setFocusContentRevealed] = useState(
    dailyGoalConfirmed === true && welcomeFinished && welcome?.homeRevealed !== false,
  );
  const [focusContentAnimating, setFocusContentAnimating] = useState(false);
  const onboardingActive = welcome?.status !== 'done' && welcome?.status !== 'skipped';
  useEffect(() => { onOnboardingChange?.(onboardingActive); }, [onboardingActive, onOnboardingChange]);
  useEffect(() => {
    if (!focusContentAnimating) return undefined;
    const timer = window.setTimeout(() => setFocusContentAnimating(false), 1000);
    return () => window.clearTimeout(timer);
  }, [focusContentAnimating]);
  const revealFocusContent = () => {
    setFocusContentRevealed(true);
    setFocusContentAnimating(true);
    setWelcome((current) => ({ ...current, homeRevealed: true }));
  };
  const welcomeSelection = focusTimer.selection?.onboarding === true;
  const [sessionTitle, setSessionTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [rating, setRating] = useState(null);
  const [customModes, setCustomModes] = useStored('focus-modes', []);
  const [customGoals, setCustomGoals] = useStored('focus-goals', []);
  const goalsMigrationRef = useRef(false);
  const [goalsMigrationReady, setGoalsMigrationReady] = useState(false);
  const [newFocusName, setNewFocusName] = useState('');
  const [newFocusDuration, setNewFocusDuration] = useState(25);
  const [newFocusColor, setNewFocusColor] = useState('#8b5cf6');
  const [newFocusIcon, setNewFocusIcon] = useState('target');
  const [newFocusPresentation, setNewFocusPresentation] = useStored('new-focus-presentation', 'modal');
  const [newGoalName, setNewGoalName] = useState('');
  const [newGoalColor, setNewGoalColor] = useState('#06b6d4');
  const [goalCreated, setGoalCreated] = useState(false);
  const [editingRoutine, setEditingRoutine] = useState(null);
  const [isEditingRoutine, setIsEditingRoutine] = useState(false);
  const [routineSaved, setRoutineSaved] = useState(false);
  const [routineError, setRoutineError] = useState('');
  const handledPlanStart = useRef(0);
  const [cyclePortalTarget, setCyclePortalTarget] = useState(null);
  const [cycleModePage, setCycleModePage] = useState(0);
  const routine = cycle.routine || ROUTINE_PRESETS.classic;

  useEffect(() => {
    if (!planStartRequest || planStartRequest.nonce <= handledPlanStart.current) return;
    const item = planItems.find((candidate) => candidate.id === planStartRequest.id);
    if (!item) return;
    handledPlanStart.current = planStartRequest.nonce;
    if (item.completed || focusTimer.running || focusTimer.paused || isBreak) return;
    setSelectedPlanIds([item.id]);
    setFocusTimerDuration(Math.max(1, Number(item.targetMinutes) || 25) * 60);
    setPendingPlanStart(item.id);
  }, [planStartRequest, planItems, focusTimer.running, focusTimer.paused, isBreak, setFocusTimerDuration]);

  const allModes = [...modes.slice(0, -1), ...customModes.map((item) => item.name), 'Novo'];
  useEffect(() => {
    if (goalsMigrationRef.current) return;
    goalsMigrationRef.current = true;
    setGoalsMigrationReady(true);
    if (!customGoals.some((item) => item?.name === 'Fundação')) {
      setCustomGoals((items) => [...defaultGoals, ...items]);
    }
  }, [customGoals, setCustomGoals]);
  const allGoals = goalsMigrationReady ? customGoals : (customGoals.length ? customGoals : defaultGoals);
  const durations = { ...modeDurations, ...Object.fromEntries(customModes.map((item) => [item.name, item.duration])) };
  const colors = {
    ...modeColors,
    ...Object.fromEntries(customModes.map((item) => [item.name, item.color])),
  };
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

  const isSessionActive = focusTimer.running || focusTimer.paused || focusTimer.elapsed > 0;
  const hasPendingCompletion = hasPendingFocusCompletion(focusTimer);
  const cycleSelectionLocked = cycle.enabled && (isSessionActive || (cycle.completedFocus || 0) > 0);
  const cycleIsCollapsed = false;
  const sessionGoalColor = allGoals.find((item) => item.name === activeGoal)?.color || '#ff7015';
  const cycleLibraryItems = [
    ...cyclePresetKeys.map((preset) => ({ ...ROUTINE_PRESETS[preset], id: preset, preset })),
    ...customRoutines.map((item) => ({ ...item, preset: `custom:${item.id}` })),
  ];
  const cycleModeItems = [
    ...cycleLibraryItems,
    { id: 'new', label: 'Novo', preset: 'new' },
  ];
  const cycleModePageSize = 4;
  const cycleModePages = Math.max(1, Math.ceil(cycleModeItems.length / cycleModePageSize));
  const visibleCycleModes = cycleModeItems.slice(
    cycleModePage * cycleModePageSize,
    (cycleModePage + 1) * cycleModePageSize,
  );

  const removeCycleRoutine = (item) => {
    if (!item.preset.startsWith('custom:')) return;
    if (!window.confirm('Excluir esta rotina?')) return;
    deleteCustomRoutine(item.id);

    if (cycle.preset !== item.preset) return;

    const fallback = cycleLibraryItems.find((candidate) => candidate.preset !== item.preset);
    if (fallback) {
      configureCycle({
        preset: fallback.preset,
        routine: fallback,
        completedFocus: 0,
        pendingBreak: false,
      });
      setFocusTimerDuration(fallback.focusMinutes * 60);
    } else {
      configureCycle({
        enabled: false,
        preset: item.preset,
        routine: item,
        completedFocus: 0,
        pendingBreak: false,
      });
    }
  };

  useEffect(() => {
    setCycleModePage((current) => Math.min(current, cycleModePages - 1));
  }, [cycleModePages]);

  useEffect(() => {
    const activeIndex = cycleModeItems.findIndex((item) => item.preset === cycle.preset);
    if (activeIndex >= 0) setCycleModePage(Math.floor(activeIndex / cycleModePageSize));
  }, [cycle.preset, customRoutines.length]);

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
    if (hasPendingCompletion && !completionHandled.current) {
      completionHandled.current = true;
      if (isBreak) {
        endBreak('completed');
        onNotice({
          variant: 'reminder',
          title: 'descanso concluído',
          message: 'inicie o próximo foco quando quiser.',
        });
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
    }
    if (!hasPendingCompletion && focusTimer.elapsed === 0) completionHandled.current = false;
  }, [hasPendingCompletion, focusTimer.sessionId, focusTimer.selection, focusTimer.endAt, focusTimer.totalDuration, focusTimer.elapsed, endBreak, isBreak, onNotice, dispatchRuleEvent, goal]);

  const handleModeChange = (m) => {
    if (focusTimer.running || focusTimer.paused || focusTimer.finished || focusTimer.elapsed > 0) return;
    if (cycleSelectionLocked) return;
    if (m === mode) {
      setMode('');
      setFocusTimerDuration(1500);
      if (cycle.enabled) {
        configureCycle({
          cycleStartFocusName: 'Foco profundo',
          cycleStartCategory: goal || 'Fundação',
        });
      }
      return;
    }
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
    if (cycle.enabled) {
      configureCycle({
        cycleStartFocusName: m || 'Foco profundo',
        cycleStartCategory: goal || 'Fundação',
      });
    }
  };

  const handleToggle = (override) => {
    const targetGoal = typeof override?.category === 'string' ? override.category : goal;
    const targetGoalColor = override?.color || sessionGoalColor;
    if (isBreak) {
      if (focusTimer.running) pauseFocusTimer();
      else startFocusTimer();
      return;
    }
    if (hasPendingCompletion) {
      setModal('finish');
      return;
    }
    if (focusTimer.running) {
      pauseFocusTimer();
    } else {
      if (!focusTimer.paused && !focusTimer.finished && focusTimer.elapsed === 0) {
        dispatchRuleEvent({
          id: `start:${Date.now()}`,
          type: 'focus_start',
          category: targetGoal,
          focusName: mode,
          focusColor: focusActionColor,
          focusIcon: customModes.find((item) => item.name === mode)?.icon || null,
          goalColor: targetGoalColor,
        });
      }
      startFocusTimer({
        focusName: mode,
        focusId: customModes.find((item) => item.name === mode)?.id ?? null,
        focusColor: focusActionColor,
        focusIcon: customModes.find((item) => item.name === mode)?.icon || null,
        category: targetGoal || 'Fundação',
        goalColor: targetGoalColor,
        planItemId: selectedPlanIds.find((id) => (
          planItems.some((item) => item.id === id && !item.completed)
        )) || null,
      });
    }
  };

  const handleQuickStart = () => {
    const name = sessionTitle.trim();
    if (!name || isSessionActive || isBreak || focusTimer.paused || focusTimer.finished) {
      handleToggle();
      return;
    }
    const existing = allGoals.find((item) => item.name.toLocaleLowerCase('pt-BR') === name.toLocaleLowerCase('pt-BR'));
    const target = existing || { id: Date.now(), name, color: '#FA7321' };
    if (!existing) setCustomGoals((items) => [...items, target]);
    setGoal(target.name);
    setLastFocusSelection((current) => ({ ...current, goal: target.name }));
    handleToggle({ category: target.name, color: target.color });
  };

  const handleQuickTitleChange = (value) => {
    setSessionTitle(value);
  };

  useEffect(() => {
    if (!pendingPlanStart || !selectedPlanIds.includes(pendingPlanStart)) return;
    setPendingPlanStart(null);
    handleToggle();
  }, [pendingPlanStart, selectedPlanIds]);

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
    if (hasPendingCompletion) {
      setModal('finish');
      return;
    }
    resetFocusTimer(durations[mode] || 1500);
  };

  const endFocusCycle = () => {
    endBreak();
    resetCycleHistory(cycle.preset);
    configureCycle({
      enabled: false,
      completedFocus: 0,
      pendingBreak: false,
      cycleStartFocusName: null,
      cycleStartCategory: null,
    });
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
    const normalizedName = normalizeGoalName(trimmedName);
    const newGoal = { id: Date.now(), name: normalizedName, color: newGoalColor };
    setCustomGoals((items) => [...items, newGoal]);
    setGoal(normalizedName);
    setLastFocusSelection((current) => ({ ...current, goal: normalizedName }));
    setNewGoalName('');
    setNewGoalColor('#06b6d4');
    setGoalCreated(true);
    window.setTimeout(() => {
      setGoalCreated(false);
      setModal('');
    }, 3400);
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
        setIsEditingRoutine(false);
        setEditingRoutine(null);
      }, 3400);
    } catch (error) {
      setRoutineError(error.message);
    }
  };

  const beginWelcome = () => {
    const trimmed = welcomeName.trim();
    const seconds = Number(welcomeSeconds);
    if (!trimmed || !welcomeDurationOptions.some((option) => option.seconds === seconds)) return;
    if (focusTimer.finished || cycle.phase === 'break') return;
    startFocusTimer({
      onboarding: true,
      focusName: trimmed,
      focusColor: '#f97316',
      category: goal || 'Fundação',
      goalColor: sessionGoalColor,
      sessionId: globalThis.crypto?.randomUUID?.() || `welcome-${Date.now()}`,
    }, seconds);
    setSessionTitle(trimmed.toLocaleLowerCase('pt-BR'));
    setWelcome({ status: 'running' });
    dispatchRuleEvent({
      id: `start:welcome:${Date.now()}`,
      type: 'focus_start',
      category: goal || 'Fundação',
      focusName: trimmed,
      focusColor: '#f97316',
      goalColor: sessionGoalColor,
    });
  };

  const skipWelcome = () => {
    if (welcome?.status === 'running') return;
    setWelcome({ status: 'skipped', homeRevealed: false });
  };

  const complete = () => {
    if (onboardingActive && welcomeSelection && rating == null) return;
    const actualSeconds = Math.max(0, Math.min(focusTimer.totalDuration, focusTimer.elapsed));
    const selection = focusTimer.selection;
    const onboardingActivityName = welcome?.name || selection?.focusName || welcomeName;
    const selectedMode = selection?.focusName || activeMode;
    const selectedGoal = selection?.category || activeGoal || 'Fundação';
    const normalizedSelectedGoal = String(selectedGoal).trim().toLocaleLowerCase('pt-BR');
    const linkedPlanItem = planItems.find((item) => item.id === selection?.planItemId)
      || planItems.find((item) => selectedPlanIds.includes(item.id) && item.book)
      || planItems.find((item) => {
        const bookTitle = String(item?.book?.title || '').trim().toLocaleLowerCase('pt-BR');
        const itemTitle = String(item?.title || '').trim().toLocaleLowerCase('pt-BR');
        return item.book && (bookTitle === normalizedSelectedGoal || itemTitle === normalizedSelectedGoal);
      })
      || planItems.find((item) => item.book && item.date === localDate())
      || null;
    const readingProgress = extractReadingProgress(
      (onboardingActive && welcomeSelection ? onboardingActivityName : sessionTitle)
        || (selectedGoal ? `Sessão de ${selectedGoal}` : ''),
    );
    const session = createSession({
      timestamp: Date.now(),
      title: (onboardingActive && welcomeSelection
        ? onboardingActivityName
        : sessionTitle) || (selectedGoal ? `Sessão de ${selectedGoal}` : 'Nova sessão'),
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
      planItemId: selection?.planItemId || linkedPlanItem?.id || null,
      bookTitle: linkedPlanItem?.book?.title || null,
      bookChapter: readingProgress.chapter || null,
      bookPageStart: readingProgress.pageStart,
      bookPageEnd: readingProgress.pageEnd,
    });
    saveSession(onboardingActive && welcomeSelection ? { ...session, onboarding: true } : session);
    if (linkedPlanItem?.book && (readingProgress.chapter || readingProgress.pageEnd != null)) {
      setPlanItems((previous) => (Array.isArray(previous) ? previous : []).map((item) => {
        if (item.id !== linkedPlanItem.id || !item.book) return item;
        const nextBook = applyReadingProgress(item.book, readingProgress);
        return {
          ...item,
          book: nextBook,
        };
      }));
    }
    if (selection?.planItemId && actualSeconds > 0) setAskCompleteId(selection.planItemId);
    if (onboardingActive && welcomeSelection) {
      setWelcome({ status: 'done', homeRevealed: false });
      setNewFocusPresentation('drawer');
    }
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
    if (!(onboardingActive && welcomeSelection)) {
      onNotice({ variant: 'reminder', title: 'registro salvo em notas' });
    }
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
            {welcome?.status === 'starting' ? (
              <p role="status">Preparando sua primeira sessão…</p>
            ) : welcome?.status !== 'running' ? (
              <>
                <h1>Um instante pode ser o começo.</h1>
                <p>O app conecta suas sessões, regras, notas e oportunidades.</p>
                <p>Comece com uma atividade real, depois você verá seu progresso no painel.</p>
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
                    placeholder="conhecer o app"
                    aria-label="o que você gostaria de realizar"
                  />
                  <details className="nexo-welcome-accordion">
                    <summary>Como funciona a primeira sessão?</summary>
                    <div className="nexo-welcome-accordion-content">
                      <p>Escolha uma duração, inicie o foco e registre como foi sua experiência ao terminar.</p>
                      <p>Seu registro fica salvo no aplicativo para acompanhar seu progresso depois.</p>
                    </div>
                  </details>
                  <label htmlFor="nexo-welcome-seconds">Duração da primeira sessão</label>
                  <div className="nexo-welcome-native-select-wrap">
                    <select
                      id="nexo-welcome-seconds"
                      className="nexo-welcome-native-select"
                      value={welcomeSeconds}
                      onChange={(event) => setWelcomeSeconds(Number(event.target.value))}
                    >
                      {welcomeDurationOptions.map(({ seconds, label }) => (
                        <option key={seconds} value={seconds}>{label}</option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="submit"
                    className="primary start nexo-welcome-start-button"
                    disabled={!welcomeName.trim()}
                    aria-label="Iniciar primeira sessão"
                  >
                    Iniciar primeira sessão
                  </button>
                </form>
                <button type="button" className="nexo-welcome-skip" onClick={skipWelcome}>pular introdução e abrir o aplicativo</button>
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
                  {welcome?.name || focusTimer.selection?.focusName || welcomeName}
                </strong>
                <div className="nexo-welcome-controls">
                  {hasPendingCompletion ? (
                    <button className="primary" type="button" onClick={() => setModal('finish')}>Avaliar minha primeira sessão</button>
                  ) : (
                    <>
                      <button className="secondary nexo-welcome-finish-button" type="button" onClick={openFinishDialog}>finalizar e avaliar</button>
                      <button className="primary start nexo-welcome-start-button" type="button" onClick={() => focusTimer.running ? pauseFocusTimer() : startFocusTimer()}>
                        {focusTimer.running ? 'pausar sessão' : 'retomar sessão'}
                      </button>
                    </>
                  )}
                </div>
                <small>O cronômetro usa um horário real e continua após recarregar a página. Mantendo as notificações ativadas o aplicativo salva seu registro customizado e envia avisos com o app fechado seja qual for o dispositivo.</small>
              </>
            )}
          </section>
        </div>
      )}
      {!onboardingActive && (
      <div
        className={[
          'focus-page-onboarding-content',
          !focusContentRevealed && 'is-hidden',
          focusContentAnimating && 'is-revealing',
        ].filter(Boolean).join(' ')}
      >
      {!isBreak && <FocusLinks activeGoal={activeGoal} navigate={navigate} />}
      {modal !== 'finish' && !isBreak && (
        <PendingRulePrompt
          pendingRules={pendingRules}
          goals={allGoals}
          acknowledgeRule={acknowledgeRule}
        />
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

      <FocusHome
        active={isSessionActive || isBreak}
        sessions={sessions}
        modes={allModes.filter((item) => item !== 'Novo')}
        mode={activeMode}
        selectionLocked={cycleSelectionLocked}
        cycleEnabled={cycle.enabled}
        onCycleStart={handleToggle}
        onCycleEnd={endFocusCycle}
        cycleActions={cycle.enabled && !isBreak && !isSessionActive ? (
          <>
            {cycle.pendingBreak && (
              <button
                ref={plannedBreakRef}
                type="button"
                className="primary start cycle-break-start"
                onClick={startPlannedBreak}
              >
                Iniciar descanso planejado • {plannedBreakMinutes(cycle)}min
                <Coffee size={16} weight="bold" aria-hidden="true" />
              </button>
            )}
            {(cycle.completedFocus || 0) > 0 && (
              <button
                type="button"
                className="primary start cycle-break-start cycle-reset-cycle-button"
                onClick={resetRoutineProgress}
              >
                reiniciar contagem de ciclos
                <ArrowCounterClockwise size={16} weight="bold" aria-hidden="true" />
              </button>
            )}
          </>
        ) : null}
        durations={durations}
        colors={colors}
        title={sessionTitle}
        onTitleChange={handleQuickTitleChange}
        onModeChange={handleModeChange}
        onNewMode={() => setModal('new-focus')}
        onStart={handleQuickStart}
        onReview={navigate ? () => navigate('Notas') : undefined}
        onOpenSession={navigate ? (sessionId) => navigate('Notas', { openSessionId: sessionId }) : undefined}
        onOpenOrganization={navigate ? () => navigate('Regras') : undefined}
        organizationView={organizationView}
        onOrganizationViewChange={onOrganizationViewChange}
        ruleEvents={ruleEvents}
        onRemoveRuleEvent={removeRuleEvent}
        onClearRuleEvents={clearRuleEvents}
        selectedPlanIds={selectedPlanIds}
        setSelectedPlanIds={setSelectedPlanIds}
        askCompleteId={askCompleteId}
        onResolveAsk={() => setAskCompleteId(null)}
        presentation={newFocusPresentation}
        onQuickstartContinue={revealFocusContent}
        quickstartRequired={welcome?.homeRevealed === false}
        goals={allGoals}
        activeGoal={activeGoal}
        onSelectGoal={(nextGoal) => {
          if (cycleSelectionLocked) return;
          const selectedGoal = nextGoal === activeGoal ? '' : nextGoal;
          setGoal(selectedGoal);
          setLastFocusSelection((current) => ({ ...current, goal: selectedGoal }));
          if (cycle.enabled) {
            configureCycle({
              cycleStartFocusName: mode || 'Foco profundo',
              cycleStartCategory: selectedGoal || 'Fundação',
            });
          }
        }}
        onNewGoal={() => setModal('new-goal')}
        onManageModes={() => {
          setFocusSettingsSaved(false);
          setModal('focus-settings');
        }}
        onManageGoals={() => {
          setGoalSettingsSaved(false);
          setModal('goal-settings');
        }}
      >
      {(isSessionActive || cycle.enabled) && (
      <section className={`focus-action-widget${isSessionActive ? ' is-immersive' : ''}${cycle.enabled ? ' has-cycle' : ''}`} aria-label="Controles do foco e histórico">
        {isSessionActive && !isBreak && !cycle.enabled && (
          <p className="focus-current-summary" aria-label="Foco e atividade atuais">
            <span>foco atual</span>
            <i aria-hidden="true">•</i>
            <strong style={{ color: focusActionColor }}>{activeMode.toLocaleLowerCase('pt-BR')}</strong>
            <i aria-hidden="true">•</i>
            <strong style={{ color: sessionGoalColor }}>{activeGoal.toLocaleLowerCase('pt-BR')}</strong>
          </p>
        )}
        {isSessionActive && cycle.enabled && (
          <CycleHistorySummary
            cycleHistory={cycleHistory}
            cycleEnabled={cycle.enabled}
            routineId={cycle.preset}
            routineFocusCount={cycle.routine?.focusCount}
          />
        )}
        {cycle.enabled && !isBreak && (
          <CycleStepper
            value={routine.focusCount}
            completed={cycle.completedFocus || 0}
            dots={routine.focusCount}
            nextBreakMinutes={plannedBreakMinutes(cycle)}
            context={{
              focus: cycle.cycleStartFocusName || activeMode,
              category: cycle.cycleStartCategory || activeGoal,
              focusColor: focusActionColor,
              categoryColor: sessionGoalColor,
              routine: routine.name || routine.label || 'pomodoro',
            }}
            completedBreaks={cycleHistory.filter((event) => (
              event.routineId === cycle.preset
              && event.type === 'break'
              && event.status === 'completed'
            )).length}
            disabled={isSessionActive || cycle.pendingBreak}
          />
        )}
        {(!cycle.enabled || isSessionActive || isBreak) && (
        <div className="focus-start-row">
          <button
            className={`primary${cycle.enabled && !focusTimer.running && !focusTimer.paused && !isBreak ? ' focus-home-play cycle-start-play-button' : ' start'}`}
            style={{ '--focus-action-color': focusActionColor, '--focus-action-icon-color': focusActionColor }}
            onClick={handleToggle}
            aria-label={cycle.enabled && !focusTimer.running && !focusTimer.paused && !isBreak ? 'Iniciar ciclo' : undefined}
            title={cycle.enabled && !focusTimer.running && !focusTimer.paused && !isBreak ? 'Iniciar ciclo' : undefined}
          >
            {focusTimer.running ? (
              <React.Fragment>
                {isBreak ? 'pausar descanso' : (
                  <React.Fragment>
                    pausar sessão <span className="start-icon"><Pause size={19} /></span>
                  </React.Fragment>
                )}
              </React.Fragment>
            ) : focusTimer.paused ? (
              <React.Fragment>
                  {isBreak ? 'Retomar descanso' : 'retomar sessão'}
              </React.Fragment>
            ) : (
              <React.Fragment>
                  {cycle.enabled ? <Play size={14} weight="fill" aria-hidden="true" /> : 'Iniciar foco'}
              </React.Fragment>
            )}
          </button>
          {cycle.enabled && !isSessionActive && !isBreak && (
            <button
              type="button"
              className="start-play-button cycle-end-cycle-button"
              aria-label="Encerrar ciclo"
              title="Encerrar ciclo"
              onClick={endFocusCycle}
            >
              <Stop size={14} weight="fill" aria-hidden="true" />
            </button>
          )}
          {isBreak && (
            <button
              type="button"
              className="start-play-button cycle-break-stop-button"
              aria-label="Encerrar descanso"
              title="Encerrar descanso"
              onClick={() => endBreak()}
            >
              <Stop size={14} weight="fill" aria-hidden="true" />
            </button>
          )}
        </div>
        )}
        {!isSessionActive && (
          <CycleHistorySummary
            cycleHistory={cycleHistory}
            cycleEnabled={cycle.enabled}
            routineId={cycle.preset}
            routineFocusCount={cycle.routine?.focusCount}
          />
        )}
      </section>
      )}
      </FocusHome>

      {(focusTimer.running || focusTimer.paused) && !isBreak && (
        <button
          className={`primary start register-session${isSessionActive ? ' focus-immersive-control' : ''}${onboardingActive && welcomeSelection ? ' onboarding-register-session' : ''}`}
          style={{ '--focus-action-color': focusActionColor, '--focus-action-icon-color': focusActionColor }}
          onClick={openFinishDialog}
        >
          registrar sessão <span className="start-icon"><NotePencil size={19} /></span>
        </button>
      )}

      {isSessionActive && !isBreak && (
        <button className={`link-center${isSessionActive ? ' focus-immersive-control' : ''}`} onClick={restart}>
          reiniciar sessão
        </button>
      )}

      {cyclePortalTarget && createPortal((<>
      {(!isSessionActive || cycle.enabled) && !(isBreak && isSessionActive) && (
        <section
          ref={cycleControlsRef}
          className={`cycle-controls${cycleIsCollapsed ? ' is-collapsed' : ''}${isBreak ? ' is-break' : ''}`}
          aria-label="Ciclos"
        >
        {cycle.enabled && !isBreak && (
          <div
            id="nexo-cycle-details"
            className="cycle-controls-content"
            aria-hidden={cycleIsCollapsed}
            inert={cycleIsCollapsed ? '' : undefined}
          >
            <div ref={cycleModeSectionRef} className="cycle-mode-section">
              <div className="cycle-mode-heading">
                <div className="cycle-mode-heading-title">
                  <strong>modos de ciclos</strong>
                  {cycleModePages > 1 && (
                    <button
                      type="button"
                      className="cycle-mode-page-next-button"
                      aria-label="Próxima página de modos de ciclos"
                      title="Próxima página"
                      onClick={() => setCycleModePage((current) => (current + 1) % cycleModePages)}
                    >
                      <ArrowRight size={14} weight="bold" aria-hidden="true" />
                    </button>
                  )}
                </div>
                <span>• {routine.focusMinutes}min | {routine.shortBreakMinutes}min | {routine.longBreakMinutes}min ({routine.focusCount} atividades)</span>
              </div>
              <div className="cycle-mode-pagination">
                <div className="cycle-mode-options" role="listbox" aria-label="Modos de ciclos">
                {visibleCycleModes.map((option) => {
                  const selected = cycle.preset === option.preset;
                  const isNew = option.preset === 'new';
                  return (
                    <button
                      key={option.id}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      className={`cycle-mode-option${selected ? ' is-selected' : ''}${isNew ? ' is-new' : ''}`}
                      disabled={isSessionActive || cycle.pendingBreak || (cycle.enabled && (cycle.completedFocus || 0) > 0)}
                      onClick={() => {
                        if (isNew) {
                          setRoutineError('');
                          setIsEditingRoutine(false);
                          setEditingRoutine({
                            name: '',
                            focusMinutes: 25,
                            shortBreakMinutes: 5,
                            longBreakMinutes: 15,
                            focusCount: 4,
                          });
                          return;
                        }
                        const selectedRoutine = option;
                        configureCycle({
                          preset: selectedRoutine.preset,
                          routine: selectedRoutine,
                          completedFocus: 0,
                          pendingBreak: false,
                        });
                        setFocusTimerDuration(selectedRoutine.focusMinutes * 60);
                      }}
                    >
                      <span>
                        {isNew ? <><Plus size={16} aria-hidden="true" /> novo</> : (option.name || option.label).toLowerCase()}
                      </span>
                    </button>
                  );
                })}
                </div>
                <FocusPagination
                  pages={cycleModePages}
                  page={cycleModePage}
                  onChange={setCycleModePage}
                  label="Paginação dos modos de ciclos"
                />
              </div>
            </div>
            <section className="cycle-routine-library" aria-label="Biblioteca de rotinas">
              <div className="cycle-routine-library-heading">
                <strong>biblioteca de ciclos</strong>
                <span>{cycleLibraryItems.length}</span>
              </div>
              {cycleLibraryItems.length === 0 ? (
                <p className="cycle-routine-empty">Você ainda não criou rotinas.</p>
              ) : (
                <div className="cycle-routine-list">
                  {cycleLibraryItems.map((item) => (
                    <article
                      className={`cycle-routine-card${cycle.preset === item.preset ? ' is-selected' : ''}${cycle.preset === item.preset && item.preset.startsWith('custom:') ? ' has-actions' : ''}`}
                      key={item.id}
                    >
                      <div className="cycle-routine-card-heading">
                        {cycle.preset === item.preset && (
                          <span className="cycle-routine-in-use" aria-label="Em uso" title="Em uso" />
                        )}
                        <strong>{(item.name || item.label).toLowerCase()}</strong>
                      </div>
                      <p>
                        {formatRoutineSummary(item)}
                        <br />
                        · {item.focusCount} atividades
                      </p>
                      {cycle.preset === item.preset && item.preset.startsWith('custom:') && (
                        <div className="cycle-routine-card-actions rule-entry-actions">
                          <button
                            type="button"
                            aria-label={`Editar rotina ${item.name || item.label}`}
                            title="Editar rotina"
                            disabled={isSessionActive || cycle.pendingBreak}
                            onClick={() => {
                              setRoutineError('');
                              setIsEditingRoutine(true);
                              setEditingRoutine({
                                ...item,
                                name: item.name || item.label,
                                id: item.preset.startsWith('custom:') ? item.id : undefined,
                              });
                            }}
                          >
                            <PencilSimple size={15} aria-hidden="true" />
                          </button>
                          {item.preset.startsWith('custom:') && (
                            <button
                              type="button"
                              className="entry-action-delete"
                              aria-label={`Remover rotina ${item.name || item.label}`}
                              title="Remover rotina"
                              disabled={isSessionActive || cycle.pendingBreak}
                              onClick={() => {
                                removeCycleRoutine(item);
                              }}
                            >
                              <Trash size={15} aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              )}
              {routineError && !editingRoutine && (
                <p className="cycle-routine-error" role="alert">{routineError}</p>
              )}
            </section>
            <WaveDivider color="#F97316" waves={18} amplitude={9} strokeWidth={2} />
            <CycleStepper
              value={routine.focusCount}
              completed={cycle.completedFocus || 0}
              dots={routine.focusCount}
              nextBreakMinutes={plannedBreakMinutes(cycle)}
              context={{
                focus: cycle.cycleStartFocusName || activeMode,
                category: cycle.cycleStartCategory || activeGoal,
                focusColor: focusActionColor,
                categoryColor: sessionGoalColor,
                routine: routine.name || routine.label || 'pomodoro',
              }}
              completedBreaks={cycleHistory.filter((event) => (
                event.routineId === cycle.preset
                && event.type === 'break'
                && event.status === 'completed'
              )).length}
              disabled={isSessionActive || cycle.pendingBreak}
            />
          </div>
        )}
        {isBreak && <p className="cycle-break-message">Descanso em andamento. Você decide quando iniciar o próximo foco.</p>}
        </section>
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
      </>), cyclePortalTarget)}

      <div
        className={`focus-immersive-content${isSessionActive ? ' is-immersive' : ''}`}
        aria-hidden={isSessionActive}
      >
        {!isSessionActive && !isBreak && (
          <label
            className="focus-coming-soon-input"
            hidden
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
            <span className="focus-coming-soon-icon" aria-hidden="true">
              <PencilSimple size={15} />
              <Microphone size={15} />
            </span>
          </label>
        )}
        <div ref={setCyclePortalTarget} className="focus-cycle-placement" />

        {focusTimer.elapsed > 0 && !focusTimer.running && !focusTimer.paused && (
          <button className="link-center" onClick={() => setModal('finish')}>
            finalizar e registrar sessão
          </button>
        )}
      </div>

      </div>
      )}

      <Modal
        open={modal === 'finish'}
        title="Registrar sessão"
        onClose={() => setModal('')}
        dismissible={!hasPendingCompletion}
        showClose={!hasPendingCompletion}
        variant={newFocusPresentation === 'drawer' ? 'drawer' : 'default'}
        closeIcon="caret"
        className="finish-session-drawer"
      >
        <PendingRulePrompt
          pendingRules={pendingRules}
          goals={allGoals}
          acknowledgeRule={acknowledgeRule}
        />
        <FinishSessionDialog
          elapsed={focusTimer.elapsed}
          goal={onboardingActive && welcomeSelection
            ? activeGoal?.toLocaleLowerCase('pt-BR')
            : activeGoal}
          goalColor={sessionGoalColor}
          mode={onboardingActive && welcomeSelection
            ? (welcome?.name || focusTimer.selection?.focusName || welcomeName || 'nova atividade').toLocaleLowerCase('pt-BR')
            : (activeMode || 'Foco profundo')}
          title={onboardingActive && welcomeSelection
            ? (sessionTitle || welcome?.name || focusTimer.selection?.focusName || welcomeName).toLocaleLowerCase('pt-BR')
            : sessionTitle}
          onTitleChange={(value) => setSessionTitle(
            onboardingActive && welcomeSelection ? value.toLocaleLowerCase('pt-BR') : value,
          )}
          notes={notes}
          onNotesChange={setNotes}
          rating={rating}
          onRatingChange={setRating}
          onSave={complete}
          onDiscard={discard}
          requireRating={onboardingActive && welcomeSelection}
          showModeLabel={!(onboardingActive && welcomeSelection)}
          showTitle={!(onboardingActive && welcomeSelection)}
          bookLinked={Boolean(planItems.some((item) => {
            if (!item?.book?.title) return false;
            if (item.id === focusTimer.selection?.planItemId) return true;
            return String(item.book.title).trim().toLocaleLowerCase('pt-BR')
              === String(activeGoal || '').trim().toLocaleLowerCase('pt-BR');
          }))}
        />
      </Modal>
      <NewFocusModal
        key={newFocusPresentation}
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
        onClose={() => {
          setFocusSettingsSaved(false);
          setModal('');
        }}
        variant={newFocusPresentation === 'drawer' ? 'drawer' : 'default'}
        closeIcon="caret"
        className="focus-settings-modal"
      >
        <FocusSettingsDialog
          modes={customModes}
          newFocusPresentation={newFocusPresentation === 'drawer' ? 'drawer' : 'modal'}
          onNewFocusPresentationChange={setNewFocusPresentation}
          onSaved={() => setFocusSettingsSaved(true)}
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
            <strong>atividade criada</strong>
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
        onClose={() => {
          setGoalSettingsSaved(false);
          setModal('');
        }}
        variant={newFocusPresentation === 'drawer' ? 'drawer' : 'default'}
        closeIcon="caret"
        className="focus-settings-modal goal-settings-modal"
      >
        <GoalSettingsDialog
          goals={allGoals}
          onSaved={() => setGoalSettingsSaved(true)}
          onSave={(updatedGoals) => {
            const normalizedGoals = updatedGoals
              .map((item) => (
                item.name === 'Fundação'
                  ? { ...item, name: 'Fundação' }
                  : { ...item, name: normalizeGoalName(item.name) }
              ))
              .filter((item) => item.name);
            const savedGoals = normalizedGoals.some((item) => item.name === 'Fundação')
              ? normalizedGoals
              : [defaultGoals[0], ...normalizedGoals];
            setCustomGoals(savedGoals);
            if (goal && !savedGoals.some((item) => item.name === goal)) {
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
          setIsEditingRoutine(false);
          setEditingRoutine(null);
        }}
        variant={newFocusPresentation === 'drawer' ? 'drawer' : 'default'}
        closeIcon="caret"
        className="cycle-routine-modal"
      >
        {routineSaved ? (
          <div className="new-focus-success focus-settings-success" role="status" aria-live="polite">
            <span><Check size={30} weight="bold" aria-hidden="true" /></span>
            <strong>{isEditingRoutine ? 'Rotina editada' : 'Rotina criada'}</strong>
          </div>
        ) : editingRoutine && (
          <CycleRoutineDialog
            routine={editingRoutine}
            error={routineError}
            isEditing={isEditingRoutine}
            onChange={(changes) => setEditingRoutine((current) => ({ ...current, ...changes }))}
            onSave={saveRoutine}
          />
        )}
      </Modal>
    </>
  );
}
