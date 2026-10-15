import React from 'react';

const modeDurations = { 'Foco profundo': 1500, Leve: 900, Estudo: 3000 };

export default function Timer({ seconds, mode, duration, color }) {
  const total = duration || modeDurations[mode] || 1500;
  const progress = Math.min(100, Math.max(0, (1 - seconds / total) * 100));
  const fmt = (n) =>
    `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;

  return (
    <div className="timer-wrap">
      <div className={'timer ' + (
        mode === 'Leve' ? 'timer-light' : mode === 'Estudo' ? 'timer-study' : ''
      )} style={{ '--progress': `${progress}%`, ...(color ? { '--timer-color': color } : {}) }}>
        <div className="timer-inner">
          <strong>{fmt(seconds)}</strong>
          <span>TEMPO DE FOCO</span>
        </div>
      </div>
    </div>
  );
}
