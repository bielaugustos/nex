import React from 'react';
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
  const [rules, setRules] = useStored('rules', initialRules);
  const [sessions, setSessions] = useStored('sessions', initialSessions);
  const [jobs, setJobs] = useStored('jobs', initialJobs);
  const [saved, setSaved] = useStored('saved', []);
  const [sound, setSound] = useStored('sound', initialSound);
  const [focusTimer, setFocusTimer] = useStored('focus-timer', initialFocusTimer);
  const [notice, setNotice] = React.useState('');

  React.useEffect(() => {
    if (!focusTimer.running || !focusTimer.endAt) return undefined;

    const updateTimer = () => {
      const remaining = Math.max(0, Math.ceil((focusTimer.endAt - Date.now()) / 1000));
      const elapsed = Math.max(0, focusTimer.totalDuration - remaining);

      if (remaining === 0) {
        setFocusTimer((timer) => ({
          ...timer,
          seconds: 0,
          elapsed: timer.totalDuration,
          running: false,
          paused: false,
          endAt: null,
          totalDuration: timer.totalDuration,
          finished: true,
        }));
        return;
      }

      setFocusTimer((timer) => ({
        ...timer,
        seconds: remaining,
        elapsed: Math.max(timer.elapsed, elapsed),
      }));
    };

    updateTimer();
    const interval = setInterval(updateTimer, 250);
    return () => clearInterval(interval);
  }, [focusTimer.running, focusTimer.endAt]);

  const startFocusTimer = () => {
    setFocusTimer((timer) => ({
      ...timer,
      running: true,
      paused: false,
      finished: false,
      totalDuration: timer.seconds + timer.elapsed,
      endAt: Date.now() + timer.seconds * 1000,
    }));
  };

  const pauseFocusTimer = () => {
    setFocusTimer((timer) => ({
      ...timer,
      running: false,
      paused: true,
      endAt: null,
    }));
  };

  const resetFocusTimer = (seconds = 1500) => {
    setFocusTimer({
      ...initialFocusTimer,
      seconds,
      totalDuration: seconds,
    });
  };

  const setFocusTimerDuration = (seconds) => {
    setFocusTimer((timer) => (
      timer.running
        ? timer
        : { ...timer, seconds, elapsed: 0, paused: false, finished: false, endAt: null, totalDuration: seconds }
    ));
  };

  const acknowledgeFocusTimerFinish = () => {
    setFocusTimer((timer) => ({ ...timer, finished: false }));
  };

  const toggleRule = (id) =>
    setRules((a) => a.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r)));

  const deleteRule = (id) =>
    setRules((a) => a.filter((r) => r.id !== id));

  const addRule = (name, description, category) =>
    setRules((a) => [...a, {
      id: Date.now(), name, description, category, enabled: true, icon: 'bell',
    }]);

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
