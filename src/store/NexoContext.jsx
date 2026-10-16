import React from 'react';
import {
  appendRuleEvents, createRule, getPendingRuleEvents, matchingRules, updateRule,
} from '../models/habit.js';
import { settleTimer, pauseTimer, startTimer, normalizeDuration } from '../lib/focusClock';
import {
  breakSeconds, canBeginPlannedBreak, normalizeRoutine, plannedBreakMinutes, ROUTINE_PRESETS,
  duplicateNamedRoutine, removeNamedRoutine, saveNamedRoutine,
} from '../lib/focusCycle.js';
import { appendCycleEvent, createCycleEvent, normalizeCycleHistory } from '../lib/cycleHistory.js';
import { initialRules, templates, initialSessions, initialJobs } from '../data/seed';
import { useStored } from '../hooks/useStored';
import { ambientSounds, createCustomSound } from '../models/sound';

const NexoContext = React.createContext(null);

const initialSound = {
  selected: 'rain',
  volume: 50,
  customSounds: [],
};

const initialFocusTimer = {
  seconds: 1500,
  elapsed: 0,
  running: false,
  paused: false,
  endAt: null,
  totalDuration: 1500,
  finished: false,
};

function cycleRuleEntries(rules, history) {
  const orderedHistory = [...history].reverse();
  let completedFocusCount = 0;
  const entries = [];

  orderedHistory.forEach((event) => {
    if (event.status !== 'completed') return;
    if (event.type === 'focus') {
      completedFocusCount += 1;
      const matches = matchingRules(rules, {
        type: 'cycle_focus_count',
        category: 'Todas',
        completedFocusCount,
      });
      entries.push(...matches.map((rule) => ({
        id: `${event.id}:${rule.id}`,
        ruleId: rule.id,
        ruleName: rule.name,
        eventType: 'cycle_focus_count',
        category: 'Todas',
        action: rule.action,
        message: rule.description || rule.name,
        status: 'shown',
        createdAt: event.timestamp,
      })));
    } else if (event.type === 'break') {
      const matches = matchingRules(rules, {
        type: 'break_end',
        category: 'Todas',
      });
      entries.push(...matches.map((rule) => ({
        id: `${event.id}:${rule.id}`,
        ruleId: rule.id,
        ruleName: rule.name,
        eventType: 'break_end',
        category: 'Todas',
        action: rule.action,
        message: rule.description || rule.name,
        status: 'shown',
        createdAt: event.timestamp,
      })));
    }
  });

  return entries;
}

export function NexoProvider({ children }) {
  const [rules, setRules] = useStored('rules', []);
  const [sessions, setSessions] = useStored('sessions', []);
  const [jobs, setJobs] = useStored('jobs', []);
  const [saved, setSaved] = useStored('saved', []);
  const [sound, setSound] = useStored('sound', initialSound);
  const [focusTimer, setFocusTimer] = useStored('focus-timer', initialFocusTimer);
  const [notice, setNotice] = React.useState('');
  const [cycle, setCycle] = useStored('focus-cycle', {
    enabled: false,
    breakMinutes: 5,
    phase: 'focus',
    completedFocus: 0,
    pendingBreak: false,
    routine: ROUTINE_PRESETS.classic,
  });
  const [ruleEvents, setRuleEvents] = useStored('rule-events', []);
  const [customRoutines, setCustomRoutines] = useStored('custom-routines', []);
  const [storedCycleHistory, setStoredCycleHistory] = useStored('cycle-history', []);
  const cycleHistory = React.useMemo(
    () => normalizeCycleHistory(storedCycleHistory),
    [storedCycleHistory],
  );
  const pendingRules = getPendingRuleEvents(ruleEvents);
  const pendingRule = pendingRules[0] || null;

  React.useEffect(() => {
    const entries = cycleRuleEntries(rules, cycleHistory);
    if (!entries.length) return;
    setRuleEvents((previous) => appendRuleEvents(previous, entries));
  }, [rules, cycleHistory]);

  React.useEffect(() => {
    if (!focusTimer.running || !focusTimer.endAt) return undefined;

    const interval = setInterval(() => {
      setFocusTimer((current) => {
        if (!current.running) return current;
        const next = settleTimer(current);
        if (!next.finished && Math.ceil(next.seconds) === Math.ceil(current.seconds)) return current;
        return next;
      });
    }, 200);
    return () => clearInterval(interval);
  }, [focusTimer.running, focusTimer.endAt]);

  const startFocusTimer = (selection) => setFocusTimer((timer) => {
    const next = startTimer(timer);
    if (next === timer || timer.elapsed > 0 || timer.paused) return next;
    return { ...next, selection: selection || null, sessionId: selection?.sessionId || (globalThis.crypto?.randomUUID?.() || `${Date.now()}`) };
  });
  const pauseFocusTimer = () => setFocusTimer((timer) => pauseTimer(timer));

  const resetFocusTimer = (seconds = 1500) => {
    setFocusTimer({
      ...initialFocusTimer,
      seconds: normalizeDuration(seconds),
      totalDuration: normalizeDuration(seconds),
    });
  };

  const setFocusTimerDuration = (seconds) => {
    setFocusTimer((timer) => (
      timer.running || timer.paused || timer.finished
        ? timer
        : {
          ...timer,
          seconds: normalizeDuration(seconds),
          elapsed: 0,
          paused: false,
          finished: false,
          endAt: null,
          totalDuration: normalizeDuration(seconds),
        }
    ));
  };

  const acknowledgeFocusTimerFinish = () => {
    setFocusTimer((timer) => ({ ...timer, finished: false }));
  };

  const configureCycle = (changes) => setCycle((previous) => ({
    ...previous,
    ...changes,
    ...(changes.routine ? {
      routine: {
        ...normalizeRoutine(changes.routine),
        ...(changes.routine.name ? { name: changes.routine.name } : {}),
        ...(changes.routine.label ? { label: changes.routine.label } : {}),
      },
    } : {}),
  }));

  const cycleLocked = focusTimer.running
    || focusTimer.paused
    || focusTimer.elapsed > 0
    || cycle.pendingBreak
    || cycle.phase === 'break';

  const saveCustomRoutine = (input) => {
    if (cycleLocked) throw new Error('Finalize a sessão ou descanso antes de editar rotinas');
    const next = saveNamedRoutine(customRoutines, input);
    setCustomRoutines(next);
    return next.find((item) => item.id === (input.id || next[next.length - 1].id));
  };

  const deleteCustomRoutine = (id) => {
    if (cycleLocked) throw new Error('Finalize a sessão ou descanso antes de excluir rotinas');
    setCustomRoutines((previous) => removeNamedRoutine(previous, id));
    if (cycle.preset === `custom:${id}`) {
      setCycle((previous) => ({
        ...previous,
        preset: 'classic',
        routine: normalizeRoutine(ROUTINE_PRESETS.classic),
        completedFocus: 0,
        pendingBreak: false,
      }));
      setFocusTimerDuration(ROUTINE_PRESETS.classic.focusMinutes * 60);
    }
    return true;
  };

  const duplicateCustomRoutine = (id) => {
    if (cycleLocked) throw new Error('Finalize a sessão ou descanso antes de duplicar rotinas');
    const result = duplicateNamedRoutine(customRoutines, id);
    setCustomRoutines(result.routines);
    return result.copy;
  };

  const resetRoutineProgress = () => {
    if (focusTimer.running || focusTimer.paused || focusTimer.elapsed > 0 || cycle.phase === 'break') return;
    setCycle((previous) => ({ ...previous, completedFocus: 0, pendingBreak: false }));
  };

  const recordCycleEvent = (event) => {
    const normalized = createCycleEvent(event);
    setStoredCycleHistory((previous) => appendCycleEvent(previous, normalized));
<<<<<<< HEAD
=======
    return normalized;
>>>>>>> feat/rules
  };
  const currentRoutineName = cycle.routine?.name
    || cycle.routine?.label
    || customRoutines.find((item) => cycle.preset === `custom:${item.id}`)?.name
    || 'Rotina';

  const beginBreak = () => {
    if (!canBeginPlannedBreak(cycle, focusTimer)) return;
    const duration = breakSeconds(plannedBreakMinutes(cycle));
    setCycle((previous) => ({ ...previous, phase: 'break', pendingBreak: false }));
    setFocusTimer({
      ...initialFocusTimer,
      seconds: duration,
      totalDuration: duration,
      sessionId: globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`,
      selection: { focusName: 'Descanso', category: 'Descanso' },
      phase: 'break',
    });
  };

  const endBreak = (reason = 'interrupted') => {
    if (cycle.phase !== 'break') return;
    const actualSeconds = Math.max(0, Math.min(focusTimer.totalDuration, focusTimer.elapsed));
<<<<<<< HEAD
    recordCycleEvent({
=======
    const event = createCycleEvent({
>>>>>>> feat/rules
      id: `break:${focusTimer.sessionId || focusTimer.endAt || focusTimer.totalDuration}`,
      type: 'break',
      status: reason === 'completed' ? 'completed' : 'interrupted',
      actualSeconds,
      plannedSeconds: focusTimer.totalDuration,
      routineName: currentRoutineName,
      routineId: cycle.preset || null,
    });
<<<<<<< HEAD
=======
    recordCycleEvent(event);
    dispatchCycleRuleEvent(event, [...cycleHistory, event]);
>>>>>>> feat/rules
    setCycle((previous) => ({ ...previous, phase: 'focus' }));
    setFocusTimer({ ...initialFocusTimer });
  };

  const toggleRule = (id) =>
    setRules((a) => a.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r)));

  const deleteRule = (id) =>
    setRules((a) => a.filter((r) => r.id !== id));

<<<<<<< HEAD
  const addRule = (name, description, category, trigger, action, afterMinutes) =>
    setRules((a) => [...a, createRule({
      name, description, category, trigger, action, afterMinutes,
=======
  const addRule = (name, description, category, trigger, action, afterMinutes, afterFocuses) =>
    setRules((a) => [...a, createRule({
      name, description, category, trigger, action, afterMinutes, afterFocuses,
>>>>>>> feat/rules
    })]);

  const editRule = (id, changes) =>
    setRules((previous) => updateRule(previous, id, changes));

  const dispatchRuleEvent = (event) => {
    const matches = matchingRules(rules, event);
    if (!matches.length) return;

    const createdAt = Date.now();
    const entries = matches.map((rule) => ({
      id: `${event.id}:${rule.id}`,
      ruleId: rule.id,
      ruleName: rule.name,
      eventType: event.type,
      category: event.category,
      action: rule.action,
      message: rule.description || rule.name,
      status: 'shown',
      createdAt,
    }));

    setRuleEvents((previous) => appendRuleEvents(previous, entries));
  };
<<<<<<< HEAD
=======
  const dispatchCycleRuleEvent = (event, history = cycleHistory) => {
    if (event.status !== 'completed') return;
    const entries = cycleRuleEntries(rules, history)
      .filter((entry) => entry.id.startsWith(`${event.id}:`));
    if (entries.length) setRuleEvents((previous) => appendRuleEvents(previous, entries));
  };
>>>>>>> feat/rules
  // Avalia o tempo efetivo persistido, nunca o tempo de relógio enquanto pausado.
  // IDs por sessão/regra impedem reenvio em ticks posteriores e após recarga.
  React.useEffect(() => {
    const sessionId = focusTimer.sessionId;
    if (!sessionId || (!focusTimer.running && !focusTimer.paused && !focusTimer.finished)) return;
    const selection = focusTimer.selection;
    const elapsedSeconds = Number(focusTimer.elapsed) || 0;
    const matches = matchingRules(rules, {
      type: 'focus_elapsed', category: selection?.category, elapsedSeconds,
    });
    if (!matches.length) return;
    const createdAt = Date.now();
    const entries = matches.map((rule) => ({
      id: `elapsed:${sessionId}:${rule.id}`,
      ruleId: rule.id, ruleName: rule.name,
      eventType: 'focus_elapsed', category: selection?.category,
      action: rule.action, message: rule.description || rule.name,
      status: 'shown', createdAt,
    }));
    setRuleEvents(previous => {
      if (entries.every(entry => previous.some(item => item.id === entry.id))) return previous;
      return appendRuleEvents(previous, entries);
    });
  }, [focusTimer.elapsed, focusTimer.running, focusTimer.paused, focusTimer.finished, focusTimer.sessionId, focusTimer.selection?.category, rules]);

  const acknowledgeRule = (id, confirmed = false) => {
    setRuleEvents((previous) => previous.map((item) => (
      item.id === id
        ? { ...item, status: confirmed ? 'confirmed' : 'dismissed' }
        : item
    )));
  };

  const toggleSaved = (id) =>
    setSaved((a) => (a.includes(id) ? a.filter((x) => x !== id) : [...a, id]));

  const saveSession = (session) => {
    setSessions((previous) => [session, ...previous]);
    const actualSeconds = Number(session.actualSeconds);
    if (cycle.enabled && actualSeconds > 0) {
<<<<<<< HEAD
      recordCycleEvent({
=======
      const event = createCycleEvent({
>>>>>>> feat/rules
        id: `focus:${session.id}`,
        type: 'focus',
        status: 'completed',
        actualSeconds,
        plannedSeconds: cycle.routine?.focusMinutes
          ? cycle.routine.focusMinutes * 60
          : focusTimer.totalDuration,
        routineName: currentRoutineName,
        routineId: cycle.preset || null,
        timestamp: session.timestamp,
      });
<<<<<<< HEAD
=======
      recordCycleEvent(event);
      dispatchCycleRuleEvent(event, [...cycleHistory, event]);
>>>>>>> feat/rules
    }
  };

  const updateSession = (id, changes) =>
    setSessions((a) => a.map((session) => (
      session.id === id ? { ...session, ...changes } : session
    )));

  const deleteSession = (id) =>
    setSessions((a) => a.filter((session) => session.id !== id));

  const setSoundSelected = (id) =>
    setSound((s) => ({ ...s, selected: id }));

  const setSoundVolume = (volume) =>
    setSound((s) => ({ ...s, volume }));

  const addCustomSound = (name) => {
    const custom = createCustomSound(name);
    setSound((s) => ({
      ...s,
      customSounds: [...s.customSounds, custom],
      selected: custom.id,
    }));
  };

  const value = {
    rules,
    setRules,
    templates,
    sessions,
    setSessions,
    saveSession,
    updateSession,
    deleteSession,
    jobs,
    setJobs,
    saved,
    toggleSaved,
    toggleRule,
    deleteRule,
    addRule,
    editRule,
    ruleEvents,
    pendingRules,
    pendingRule,
    dispatchRuleEvent,
    dispatchCycleRuleEvent,
    acknowledgeRule,
    sound,
    setSoundSelected,
    setSoundVolume,
    addCustomSound,
    ambientSounds,
    focusTimer,
    cycle,
    cycleHistory,
    recordCycleEvent,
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
    notice,
    setNotice,
  };

  return <NexoContext.Provider value={value}>{children}</NexoContext.Provider>;
}

export const useNexo = () => {
  const ctx = React.useContext(NexoContext);
  if (!ctx) throw new Error('useNexo must be used within NexoProvider');
  return ctx;
};
