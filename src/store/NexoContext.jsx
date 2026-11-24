import React from 'react';
import {
  appendRuleEvents, createRule, cycleRuleEntries, getPendingRuleEvents, matchingRules, updateRule,
} from '../models/habit.js';
import { settleTimer, pauseTimer, startTimer, normalizeDuration } from '../lib/focusClock';
import {
  breakSeconds, canBeginPlannedBreak, normalizeRoutine, plannedBreakMinutes, ROUTINE_PRESETS,
  duplicateNamedRoutine, removeNamedRoutine, saveNamedRoutine,
} from '../lib/focusCycle.js';
import { appendCycleEvent, createCycleEvent, normalizeCycleHistory } from '../lib/cycleHistory.js';
import {
  initialRules, initialSessions, templates, initialJobs,
} from '../data/seed';
import { useStored } from '../hooks/useStored';

const LEGACY_EXAMPLE_JOB_IDS = new Set([
  '1',
  '2',
  'community-example-1',
  'community-example-2',
]);
import { syncDeviceFocusWindow } from '../lib/authenticatedPushClient.js';
import { ambientSounds, createCustomSound } from '../models/sound';
import { normalizeJobSource } from '../lib/jobRecords.js';
import { addNotification } from '../lib/notificationCenter.js';
import {
  careerJobNotice, focusFinishedNotice, journalReminderNotice, ruleEventNotice,
} from '../lib/notificationEvents.js';
import { normalizeNotificationPreferences, allowEventNotice } from '../lib/notificationPreferences.js';
import { discoverJobs } from '../lib/jobMatching.js';
import { normalizeProfessionalProfile } from '../lib/jobRecords.js';
import { normalizeJobPreferences } from '../lib/jobPreferences.js';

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

export function NexoProvider({ children }) {
  const [rules, setRules] = useStored('rules', []);
  const [notifications, setNotifications] = useStored('notifications', []);
  const [eventPrefs] = useStored('notification-preferences', {});
  const [diaryEntries] = useStored('diary-entries', []);
  const [careerProfile] = useStored('professional-profile', {});
  const [careerPreferences] = useStored('job-preferences', {});
  const [careerInterests] = useStored('job-interests', {});
  const [sessions, setSessions] = useStored('sessions', initialSessions);
  const [jobs, setJobs] = useStored('jobs', initialJobs);
  const [saved, setSaved] = useStored('saved', []);
  const [sound, setSound] = useStored('sound', initialSound);
  const [focusTimer, setFocusTimer] = useStored('focus-timer', initialFocusTimer);
  const [gems, setGems] = useStored('gems', 0);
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
  const [demoDataCleaned, setDemoDataCleaned] = useStored('demo-data-cleaned-v2', false);
  const [communityExampleSeeded, setCommunityExampleSeeded] = useStored(
    'community-example-seeded-v1',
    false,
  );
  const cycleHistory = React.useMemo(
    () => normalizeCycleHistory(storedCycleHistory),
    [storedCycleHistory],
  );
  const pendingRules = getPendingRuleEvents(ruleEvents);
  const pendingRule = pendingRules[0] || null;

  React.useEffect(() => {
    if (demoDataCleaned) return;
    setStoredCycleHistory((current) => {
      if (!Array.isArray(current)) return [];
      const cleaned = current.filter((event) => !String(event?.id || '').startsWith('demo-cycle-'));
      return cleaned.length === current.length ? current : cleaned;
    });
    setSessions((current) => {
      if (!Array.isArray(current)) return [];
      const cleaned = current.filter((session) => !String(session?.id || '').startsWith('demo-session-'));
      return cleaned.length === current.length ? current : cleaned;
    });
    setDemoDataCleaned(true);
  }, [demoDataCleaned, setDemoDataCleaned, setSessions, setStoredCycleHistory]);

  // The server retains this window while the PWA is closed. Never block the timer
  // on network/auth errors; the user can keep using focus offline.
  React.useEffect(() => {
    const until = focusTimer.running && !focusTimer.finished
      && Number.isSafeInteger(focusTimer.endAt) && focusTimer.endAt > Date.now()
      ? focusTimer.endAt : null;
    void syncDeviceFocusWindow(until).catch(() => {});
  }, [focusTimer.running, focusTimer.endAt, focusTimer.finished]);

  React.useEffect(() => {
    const entry = focusFinishedNotice(focusTimer);
    if (entry) {
      setNotifications((previous) => (
        allowEventNotice(eventPrefs, entry, previous) ? addNotification(previous, entry) : previous
      ));
    }
  }, [focusTimer.finished, focusTimer.sessionId, eventPrefs, setNotifications]);

  React.useEffect(() => {
    const pending = ruleEvents.filter((event) => event.status === 'shown');
    if (!pending.length) return;
    setNotifications((previous) => pending.reduce((list, event) => {
      const notice = ruleEventNotice(event);
      return notice && allowEventNotice(eventPrefs, notice, list)
        ? addNotification(list, notice)
        : list;
    }, previous));
  }, [ruleEvents, eventPrefs, setNotifications]);

  React.useEffect(() => {
    const preferences = normalizeNotificationPreferences(eventPrefs);
    if (preferences.journalReminder !== true || !preferences.categories.journal) return undefined;

    const check = () => {
      const current = new Date();
      if (current.getHours() < 18) return;
      const notice = journalReminderNotice(diaryEntries, current, true);
      if (notice) {
        setNotifications((previous) => (
          allowEventNotice(eventPrefs, notice, previous)
            ? addNotification(previous, notice)
            : previous
        ));
      }
    };

    check();
    const interval = setInterval(check, 60_000);
    return () => clearInterval(interval);
  }, [diaryEntries, eventPrefs, setNotifications]);

  const knownJobs = React.useRef(null);
  React.useEffect(() => {
    const current = new Set((Array.isArray(jobs) ? jobs : []).map((job) => String(job.id)));
    if (knownJobs.current === null) {
      knownJobs.current = current;
      return;
    }

    const newlyImported = jobs.filter((job) => (
      !knownJobs.current.has(String(job.id))
      && job.source === 'community'
      && job.externalFeed
    ));
    knownJobs.current = current;
    const preferences = normalizeNotificationPreferences(eventPrefs);
    if (preferences.careerMatches !== true || !preferences.categories.career || !newlyImported.length) return;

    const profile = normalizeProfessionalProfile(careerProfile);
    const scored = discoverJobs(
      jobs,
      profile,
      normalizeJobPreferences(careerPreferences),
      careerInterests,
    );
    const importedIds = new Set(newlyImported.map((job) => String(job.id)));
    setNotifications((previous) => scored.reduce((all, result) => {
      if (!importedIds.has(String(result.job.id))) return all;
      if ((preferences.careerMinScore ?? 'high') === 'high' && result.relevance.score < 4) return all;
      const notice = careerJobNotice(result.job, result.relevance);
      return notice && allowEventNotice(eventPrefs, notice, all)
        ? addNotification(all, notice)
        : all;
    }, previous));
  }, [
    jobs, eventPrefs, careerProfile, careerPreferences, careerInterests, setNotifications,
  ]);

  React.useEffect(() => {
    setJobs((current) => {
      if (!Array.isArray(current)) return initialJobs;
      const normalized = current.map((job) => {
        const normalizedJob = normalizeJobSource(job);
        return normalizedJob;
      });
      const cleaned = normalized.filter((job) => (
        !LEGACY_EXAMPLE_JOB_IDS.has(String(job?.id))
        && job?.source !== 'seed'
      ));
      if (communityExampleSeeded) return cleaned;
      const existingIds = new Set(cleaned.map((job) => String(job?.id)));
      const examples = initialJobs.filter((job) => (
        job?.source === 'community' && !existingIds.has(String(job.id))
      ));
      return examples.length ? [...cleaned, ...examples] : cleaned;
    });
    if (!communityExampleSeeded) setCommunityExampleSeeded(true);
  }, [communityExampleSeeded, setCommunityExampleSeeded, setJobs]);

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

  const startFocusTimer = (selection, durationSeconds = null) => setFocusTimer((timer) => {
    if (durationSeconds != null && (timer.running || timer.paused || timer.finished)) return timer;
    const preparedTimer = durationSeconds == null
      ? timer
      : {
        ...timer,
        seconds: normalizeDuration(durationSeconds),
        elapsed: 0,
        paused: false,
        endAt: null,
        totalDuration: normalizeDuration(durationSeconds),
        finished: false,
      };
    const next = startTimer(preparedTimer);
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
    resetCycleHistory(cycle.preset);
  };

  const recordCycleEvent = (event) => {
    const normalized = createCycleEvent(event);
    setStoredCycleHistory((previous) => appendCycleEvent(previous, normalized));
    return normalized;
  };
  const resetCycleHistory = (routineId) => {
    const targetRoutineId = routineId || null;
    setStoredCycleHistory((previous) => (
      previous.filter((event) => event.routineId !== targetRoutineId)
    ));
  };
  const currentRoutineName = cycle.routine?.name
    || cycle.routine?.label
    || customRoutines.find((item) => cycle.preset === `custom:${item.id}`)?.name
    || 'Rotina';

  const beginBreak = () => {
    if (!canBeginPlannedBreak(cycle, focusTimer)) return;
    const breakMinutes = plannedBreakMinutes(cycle);
    const duration = breakSeconds(breakMinutes);
    const routine = normalizeRoutine(cycle.routine);
    const sequenceComplete = (cycle.completedFocus || 0) >= routine.focusCount;
    setCycle((previous) => ({
      ...previous,
      phase: 'break',
      pendingBreak: false,
      ...(sequenceComplete ? { completedFocus: 0 } : {}),
    }));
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
    const event = createCycleEvent({
      id: `break:${focusTimer.sessionId || focusTimer.endAt || focusTimer.totalDuration}`,
      type: 'break',
      status: reason === 'completed' ? 'completed' : 'interrupted',
      actualSeconds,
      plannedSeconds: focusTimer.totalDuration,
      routineName: currentRoutineName,
      routineId: cycle.preset || null,
    });
    recordCycleEvent(event);
    setCycle((previous) => ({ ...previous, phase: 'focus' }));
    setFocusTimer({ ...initialFocusTimer });
  };

  const toggleRule = (id) =>
    setRules((a) => a.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r)));

  const deleteRule = (id) =>
    setRules((a) => a.filter((r) => r.id !== id));

  const addRule = (name, description, category, trigger, action, afterMinutes, afterFocuses) => {
    const rule = createRule({
      name, description, category, trigger, action, afterMinutes, afterFocuses,
    });
    setRules((current) => [...current, rule]);
    return rule;
  };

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
      focusName: event.focusName || null,
      focusColor: event.focusColor || null,
      focusIcon: event.focusIcon || null,
      goalColor: event.goalColor || null,
      action: rule.action,
      message: rule.description || rule.name,
      status: 'shown',
      createdAt,
    }));

    setRuleEvents((previous) => appendRuleEvents(previous, entries));
  };
  // Avalia o tempo efetivo persistido, nunca o tempo de relógio enquanto pausado.
  // IDs por sessão/regra impedem reenvio em ticks posteriores e após recarga.
  React.useEffect(() => {
    const sessionId = focusTimer.sessionId;
    if (
      cycle.phase === 'break'
      || !sessionId
      || (!focusTimer.running && !focusTimer.paused && !focusTimer.finished)
    ) return;
    const selection = focusTimer.selection;
    const elapsedSeconds = Number(focusTimer.elapsed) || 0;
    const matches = matchingRules(rules, {
      type: 'focus_elapsed',
      category: selection?.category,
      elapsedSeconds,
      focusName: selection?.focusName,
      focusColor: selection?.focusColor,
      focusIcon: selection?.focusIcon,
      goalColor: selection?.goalColor,
    });
    if (!matches.length) return;
    const createdAt = Date.now();
    const entries = matches.map((rule) => ({
      id: `elapsed:${sessionId}:${rule.id}`,
      ruleId: rule.id, ruleName: rule.name,
      eventType: 'focus_elapsed', category: selection?.category,
      focusName: selection?.focusName || null,
      focusColor: selection?.focusColor || null,
      focusIcon: selection?.focusIcon || null,
      goalColor: selection?.goalColor || null,
      action: rule.action, message: rule.description || rule.name,
      status: 'shown', createdAt,
    }));
    setRuleEvents(previous => {
      if (entries.every(entry => previous.some(item => item.id === entry.id))) return previous;
      return appendRuleEvents(previous, entries);
    });
  }, [cycle.phase, focusTimer.elapsed, focusTimer.running, focusTimer.paused, focusTimer.finished, focusTimer.sessionId, focusTimer.selection?.category, rules]);

  const acknowledgeRule = (id, confirmed = false) => {
    setRuleEvents((previous) => previous.map((item) => (
      item.id === id
        ? { ...item, status: confirmed ? 'confirmed' : 'dismissed' }
        : item
    )));
  };
  const removeRuleEvent = (id) => {
    setRuleEvents((previous) => previous.filter((item) => item.id !== id));
  };
  const clearRuleEvents = () => {
    setRuleEvents([]);
  };

  const toggleSaved = (id) =>
    setSaved((a) => (a.includes(id) ? a.filter((x) => x !== id) : [...a, id]));

  const saveSession = (session) => {
    setSessions((previous) => [session, ...previous]);
    const actualSeconds = Number(session.actualSeconds);
    if (cycle.enabled && actualSeconds > 0) {
      const event = createCycleEvent({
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
      recordCycleEvent(event);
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

  const addGems = (amount) => {
    const increment = Math.floor(Number(amount));
    if (!Number.isFinite(increment) || increment <= 0) return;
    setGems((previous) => previous + increment);
  };

  const resetGems = () => setGems(0);

  const value = {
    rules,
    setRules,
    notifications,
    setNotifications,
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
    acknowledgeRule,
    removeRuleEvent,
    clearRuleEvents,
    sound,
    gems,
    addGems,
    resetGems,
    setSoundSelected,
    setSoundVolume,
    addCustomSound,
    ambientSounds,
    focusTimer,
    cycle,
    cycleHistory,
    recordCycleEvent,
    resetCycleHistory,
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
