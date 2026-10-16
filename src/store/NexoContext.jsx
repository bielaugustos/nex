import React from 'react';
import { createRule, matchingRules } from '../models/habit.js';
import { settleTimer, pauseTimer, startTimer, normalizeDuration } from '../lib/focusClock';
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

export function NexoProvider({ children }) {
  const [rules, setRules] = useStored('rules', []);
  const [sessions, setSessions] = useStored('sessions', []);
  const [jobs, setJobs] = useStored('jobs', []);
  const [saved, setSaved] = useStored('saved', []);
  const [sound, setSound] = useStored('sound', initialSound);
  const [focusTimer, setFocusTimer] = useStored('focus-timer', initialFocusTimer);
  const [notice, setNotice] = React.useState('');
  const [ruleEvents, setRuleEvents] = useStored('rule-events', []);
  const [pendingRules, setPendingRules] = React.useState([]);
  const pendingRule = pendingRules[0] || null;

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
    return { ...next, selection: selection || null };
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

  const toggleRule = (id) =>
    setRules((a) => a.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r)));

  const deleteRule = (id) =>
    setRules((a) => a.filter((r) => r.id !== id));

  const addRule = (name, description, category, trigger, action) =>
    setRules((a) => [...a, createRule({
      name, description, category, trigger, action,
    })]);

  const dispatchRuleEvent = (event) => {
    const matches = matchingRules(rules, event);
    if (!matches.length) return;

    const entries = matches.map((rule) => ({
      id: `${event.id}:${rule.id}`,
      ruleId: rule.id,
      ruleName: rule.name,
      eventType: event.type,
      category: event.category,
      action: rule.action,
      message: rule.description || rule.name,
      status: 'shown',
      createdAt: Date.now(),
    }));

    setRuleEvents((previous) => {
      const ids = new Set(previous.map((item) => item.id));
      return [...entries.filter((item) => !ids.has(item.id)), ...previous].slice(0, 300);
    });
    setPendingRules((previous) => [
      ...previous,
      ...entries.filter((entry) => !previous.some((item) => item.id === entry.id)),
    ]);
  };

  const acknowledgeRule = (id, confirmed = false) => {
    setRuleEvents((previous) => previous.map((item) => (
      item.id === id
        ? { ...item, status: confirmed ? 'confirmed' : 'dismissed' }
        : item
    )));
    setPendingRules((previous) => previous.filter((item) => item.id !== id));
  };

  const toggleSaved = (id) =>
    setSaved((a) => (a.includes(id) ? a.filter((x) => x !== id) : [...a, id]));

  const saveSession = (session) =>
    setSessions((a) => [session, ...a]);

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
    ruleEvents,
    pendingRule,
    dispatchRuleEvent,
    acknowledgeRule,
    sound,
    setSoundSelected,
    setSoundVolume,
    addCustomSound,
    ambientSounds,
    focusTimer,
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
