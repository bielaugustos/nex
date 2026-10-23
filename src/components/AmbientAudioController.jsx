import React from 'react';
import { useNexo } from '../store/NexoContext.jsx';
import { useStored } from '../hooks/useStored';
import {
  createAmbientAudio, normalizeAmbientSettings,
} from '../lib/ambientAudio.js';

const AmbientAudioContext = React.createContext(null);

export function AmbientAudioProvider({ children }) {
  const { focusTimer, cycle } = useNexo();
  const [stored, setStored] = useStored('focus-environment', {
    profile: 'none',
    volume: 30,
    focusOnly: true,
  });
  const settings = normalizeAmbientSettings(stored);
  const [listening, setListening] = React.useState(false);
  const player = React.useRef(null);
  const active = listening && (!settings.focusOnly || (focusTimer.running && cycle.phase !== 'break'));

  React.useEffect(() => {
    if (!player.current) return;
    if (active) player.current.update(settings.profile, settings.volume);
    else player.current.mute();
  }, [active, settings.profile, settings.volume]);

  React.useEffect(() => () => {
    player.current?.close();
    player.current = null;
  }, []);

  React.useEffect(() => {
    const resume = () => {
      if (listening) void player.current?.resume();
    };
    document.addEventListener('visibilitychange', resume);
    window.addEventListener('pageshow', resume);
    return () => {
      document.removeEventListener('visibilitychange', resume);
      window.removeEventListener('pageshow', resume);
    };
  }, [listening]);

  const toggle = async () => {
    if (listening) {
      player.current?.mute();
      setListening(false);
      return;
    }

    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!player.current) player.current = createAmbientAudio(AudioContextClass);
      await player.current.play(settings.profile, settings.volume);
      setListening(true);
    } catch (error) {
      player.current?.close();
      player.current = null;
      throw error;
    }
  };

  const value = React.useMemo(() => ({
    settings,
    setSettings: setStored,
    listening,
    toggle,
  }), [listening, settings, setStored]);

  return (
    <AmbientAudioContext.Provider value={value}>
      {children}
    </AmbientAudioContext.Provider>
  );
}

export function useAmbientAudio() {
  const value = React.useContext(AmbientAudioContext);
  if (!value) throw new Error('useAmbientAudio must be used within AmbientAudioProvider');
  return value;
}
