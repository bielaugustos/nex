import React from 'react';

export function WaveDivider({
  color = '#F97316',
  amplitude = 28,
  waves = 4,
  strokeWidth = 3,
  className = '',
}) {
  const waveAmplitude = Math.max(0, Math.min(amplitude, 40));
  const center = 28;
  const waveCount = Math.max(1, Math.min(Math.round(waves), 24));
  const waveWidth = 360 / waveCount;
  const path = Array.from({ length: waveCount }, (_, index) => {
    const start = index * waveWidth;
    const quarter = waveWidth / 4;
    const midpoint = start + waveWidth / 2;
    const end = start + waveWidth;
    return [
      `C${start + quarter} ${center - waveAmplitude} ${start + quarter} ${center - waveAmplitude} ${midpoint} ${center}`,
      `C${start + quarter * 3} ${center + waveAmplitude} ${start + quarter * 3} ${center + waveAmplitude} ${end} ${center}`,
    ].join(' ');
  }).join(' ');

  return (
    <svg
      className={`wave-divider ${className}`.trim()}
      viewBox="0 0 360 56"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path d={`M0 ${center} ${path}`} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
    </svg>
  );
}

export default WaveDivider;
