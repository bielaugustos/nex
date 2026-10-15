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

export function NexoProvider({ children }) {
  const [rules, setRules] = useStored('rules', initialRules);
  const [sessions, setSessions] = useStored('sessions', initialSessions);
  const [jobs, setJobs] = useStored('jobs', initialJobs);
  const [saved, setSaved] = useStored('saved', []);
  const [sound, setSound] = useStored('sound', initialSound);
  const [notice, setNotice] = React.useState('');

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
