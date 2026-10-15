import React from 'react';
import { SpeakerSimpleX, Waveform } from '@phosphor-icons/react';
import { useNexo } from '../store/NexoContext.jsx';

export default function SoundSettings() {
  const {
    sound,
    setSoundSelected,
    ambientSounds,
  } = useNexo();
  const allSounds = [...ambientSounds, ...sound.customSounds];
  const selected = sound.selected;

  return (
    <section className="sound-settings">
      <div className="sound-settings-head"><h3>AMBIENTE SONORO</h3></div>

      <div className="sound-grid">
        {allSounds.slice(0, 2).map((s) => {
          const isActive = selected === s.id;
          return (
            <button
              key={s.id}
              type="button"
              className={'sound-option ' + (isActive ? 'active' : '')}
              onClick={() => setSoundSelected(isActive ? null : s.id)}
            >
              {s.id === 'none' && <SpeakerSimpleX size={16} />}
              {s.id === 'white-noise' && <Waveform size={16} />}
              <span>{s.name}</span>
            </button>
          );
        })}
      </div>

    </section>
  );
}
