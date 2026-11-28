import React, { useEffect, useMemo, useState } from 'react';

export const RADIAL_TIMER_PRESETS = [5, 15, 25, 45, 60].map((minutes) => ({
  label: `${minutes} min`,
  seconds: minutes * 60,
}));

const RING_COLORS = [
  'var(--color-danger)',
  '#f97316',
  '#eab308',
  '#22c55e',
  '#06b6d4',
  '#3b82f6',
  '#8b5cf6',
  '#ec4899',
];

const RING_COUNT = 8;
const DEFAULT_DURATION = 25 * 60;

export function clamp(value, min = 0, max = 1) {
  return Math.min(max, Math.max(min, value));
}

export function calculateRingProgress(elapsedSeconds, totalSeconds, index) {
  const stagger = Math.min(totalSeconds / (RING_COUNT + 1), 0.12);
  const fillDuration = Math.max(0.01, totalSeconds - (RING_COUNT - 1) * stagger);
  return clamp((elapsedSeconds - index * stagger) / fillDuration);
}

function createWavePath(radius, index) {
  const points = 128;
  const amplitude = index < 0 ? 0 : 2.4 + (index % 3) * 0.35;
  const waveCount = index < 0 ? 0 : 5 + (index % 3);
  const phase = index < 0 ? 0 : index * 0.7;
  const exponent = 4.5;

  return Array.from({ length: points + 1 }, (_, pointIndex) => {
    const angle = -Math.PI / 2 + (pointIndex / points) * Math.PI * 2;
    const wave = Math.sin(angle * waveCount + phase) * amplitude;
    const cosine = Math.cos(angle);
    const sine = Math.sin(angle);
    const x = 160 + Math.sign(cosine) * radius * Math.abs(cosine) ** (2 / exponent)
      + cosine * wave;
    const y = 160 + Math.sign(sine) * radius * Math.abs(sine) ** (2 / exponent)
      + sine * wave;
    return `${pointIndex === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${y.toFixed(2)}`;
  }).join(' ');
}

function formatTimeParts(seconds) {
  const safeSeconds = Math.max(0, Math.round(seconds));
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const remainingSeconds = safeSeconds % 60;

  return {
    full: [hours, minutes, remainingSeconds]
      .map((value) => String(value).padStart(2, '0'))
      .join(':'),
    hours: hours > 0 ? String(hours).padStart(2, '0') : null,
    display: `${String(minutes).padStart(2, '0')}:${String(remainingSeconds).padStart(2, '0')}`,
  };
}

export default function RadialFocusTimer({
  seconds,
  totalDuration = DEFAULT_DURATION,
  elapsed = 0,
  endAt = null,
  running = false,
  paused = false,
  completed = false,
}) {
  const safeTotal = Math.max(1, Number(totalDuration) || DEFAULT_DURATION);
  const safeSeconds = Math.max(0, Math.min(safeTotal, Number(seconds) || 0));
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!running || !endAt) return undefined;

    let frame;
    const update = () => {
      setNow(Date.now());
      frame = requestAnimationFrame(update);
    };

    frame = requestAnimationFrame(update);
    return () => cancelAnimationFrame(frame);
  }, [endAt, running]);

  const visualRemaining = running && endAt
    ? Math.max(0, (endAt - now) / 1000)
    : safeSeconds;
  const visualElapsed = running && endAt
    ? safeTotal - visualRemaining
    : Math.max(0, Math.min(safeTotal, Number(elapsed) || 0));
  const timeParts = formatTimeParts(visualRemaining);
  const status = completed || safeSeconds === 0 && elapsed > 0
    ? 'concluído'
    : running
      ? 'em foco'
      : paused
        ? 'pausado'
        : 'pronto';

  const rings = useMemo(() => RING_COLORS.map((color, index) => {
    const radius = 145 - index * 18;
    const circumference = 2 * Math.PI * radius;
    const progress = calculateRingProgress(visualElapsed, safeTotal, index);

    return {
      color,
      radius,
      progress,
      path: createWavePath(radius, index),
    };
  }), [safeTotal, visualElapsed]);

  return (
    <div className="timer-wrap">
      <div className={`radial-focus-timer${paused ? ' is-paused' : ''}${running ? ' is-running' : ''}`}>
        <svg
          className="radial-focus-timer-svg"
          viewBox="0 0 320 320"
          role="img"
          aria-label={`Temporizador ${timeParts.full}. Estado: ${status}.`}
        >
          <path
            className="radial-focus-timer-background"
            d={createWavePath(145, -1)}
            fill="none"
            stroke="#3a3a3a"
            strokeWidth="10"
          />
          {rings.map((ring, index) => {
            if (ring.progress === 0) return null;

            const isComplete = ring.progress >= 1;
            return (
              <path
                className={`radial-focus-timer-progress${isComplete ? ' is-complete' : ''}`}
                key={RING_COLORS[index]}
                d={ring.path}
                fill="none"
                stroke={ring.color}
                strokeWidth="10"
                strokeLinecap="round"
                pathLength="1"
                strokeDasharray={`${ring.progress} 1`}
                strokeDashoffset="0"
              />
            );
          })}
        </svg>
        <div className="radial-focus-timer-content">
          {timeParts.hours && <small className="radial-focus-timer-hours">{timeParts.hours}</small>}
          <strong>{timeParts.display}</strong>
          <span>{status}</span>
        </div>
      </div>
    </div>
  );
}
