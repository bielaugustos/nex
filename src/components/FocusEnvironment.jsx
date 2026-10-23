import React from 'react';
import {
  CaretDown, CloudRain, CloudLightning, Fire, SpeakerSimpleX, Waveform, Wind, Waves,
} from '@phosphor-icons/react';
import {
  AMBIENT_PROFILES,
} from '../lib/ambientAudio.js';
import { useAmbientAudio } from './AmbientAudioController.jsx';

const ambientIcons = {
  none: SpeakerSimpleX,
  'white-noise': Waveform,
  rain: CloudRain,
  ocean: Waves,
  wind: Wind,
  fireplace: Fire,
  storm: CloudLightning,
};

const ambientColors = {
  none: '#8a8a8e',
  'white-noise': '#a78bfa',
  rain: '#60a5fa',
  ocean: '#22d3ee',
  wind: '#94a3b8',
  fireplace: '#fb923c',
  storm: '#818cf8',
};

export default function FocusEnvironment() {
  const {
    settings, setSettings, listening, toggle,
  } = useAmbientAudio();
  const [expanded, setExpanded] = React.useState(false);
  const [showVolume, setShowVolume] = React.useState(false);
  const [error, setError] = React.useState('');
  const environmentRef = React.useRef(null);

  const toggleExpanded = () => {
    setExpanded((visible) => !visible);
    requestAnimationFrame(() => {
      environmentRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  return (
    <section
      ref={environmentRef}
      className={`focus-environment-section${expanded ? '' : ' is-collapsed'}`}
      aria-label="Ambiente de concentração"
    >
      <div className="focus-environment-head">
        <div className="focus-environment-title">
          <strong>Ambiente de concentração</strong>
        </div>
      </div>
      <div className="focus-environment">
        <div className="focus-environment-card-head">
          <span className="focus-environment-field-title">
            Som ambiente <i aria-hidden="true">•</i> <small>Sons gerados no dispositivo</small>
          </span>
          <button
            type="button"
            className="focus-environment-toggle-button"
            aria-label={expanded ? 'Recolher ambiente de concentração' : 'Expandir ambiente de concentração'}
            aria-expanded={expanded}
            onClick={toggleExpanded}
          >
            <CaretDown size={15} />
          </button>
        </div>
        <div className="focus-environment-content">
          <div className="focus-environment-field">
        <div className="chips centered focus-environment-sounds" role="group" aria-label="Escolha do som ambiente">
          {AMBIENT_PROFILES.map((item) => {
            const Icon = ambientIcons[item.id];
            const isActive = settings.profile === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`chip${isActive ? ' selected' : ''}`}
                style={{ '--goal-color': ambientColors[item.id] }}
                aria-pressed={isActive}
                onClick={() => setSettings((old) => ({ ...old, profile: item.id }))}
              >
                <Icon size={15} aria-hidden="true" />
                {item.name}
              </button>
            );
          })}
          </div>
          </div>
          <div className="focus-environment-actions">
            <button
              type="button"
              className="primary nexo-welcome-start-button nexo-welcome-neobrutalist-button focus-environment-volume-toggle"
              aria-expanded={showVolume}
              onClick={() => setShowVolume((visible) => !visible)}
            >
              {showVolume ? 'Ocultar volume' : `Volume: ${settings.volume}%`}
              <span className="nexo-welcome-neobrutalist-icon nexo-welcome-neobrutalist-icon-small">
                <Waveform size={11} aria-hidden="true" />
              </span>
            </button>
            <button
              type="button"
              className="primary nexo-welcome-start-button nexo-welcome-neobrutalist-button"
              disabled={settings.profile === 'none' && !listening}
              onClick={() => {
                void toggle().then(() => setError('')).catch(() => {
                  setError('Não foi possível iniciar o áudio neste navegador.');
                });
              }}
            >
              {listening ? 'Desligar ambiente' : 'Ativar ambiente'}
              <span className="nexo-welcome-neobrutalist-icon nexo-welcome-neobrutalist-icon-small">
                {listening
                  ? <SpeakerSimpleX size={11} aria-hidden="true" />
                  : <Waves size={11} aria-hidden="true" />}
              </span>
            </button>
          </div>
          {showVolume && (
            <label className="focus-environment-field focus-environment-volume">
              Volume: {settings.volume}%
              <input
                type="range"
                min="0"
                max="100"
                step="5"
                value={settings.volume}
                onChange={(event) => setSettings((old) => ({
                  ...old,
                  volume: Number(event.target.value),
                }))}
              />
            </label>
          )}
          <label className="focus-environment-toggle">
            <span>Tocar somente durante o foco ativo</span>
            <input
              className="cycle-toggle-input"
              type="checkbox"
              checked={settings.focusOnly}
              onChange={(event) => setSettings((old) => ({
                ...old,
                focusOnly: event.target.checked,
              }))}
            />
            <span className="cycle-toggle" aria-hidden="true">
              <span />
            </span>
          </label>
          {listening && settings.focusOnly && !running && (
            <p className="focus-environment-note">
              Áudio ativado; aguardando o início ou a retomada do foco.
            </p>
          )}
          {error && <p role="alert" className="focus-environment-error">{error}</p>}
        </div>
      </div>
    </section>
  );
}
