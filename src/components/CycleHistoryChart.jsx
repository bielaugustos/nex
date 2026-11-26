import React from 'react';
import { cycleHistoryByDay } from '../lib/cycleHistory.js';
import '../styles/cycleHistoryChart.css';

const minutes = (seconds) => `${Math.round(seconds / 60)}m`;

export default function CycleHistoryChart({ history }) {
  const days = React.useMemo(() => cycleHistoryByDay(history, 7), [history]);
  const max = Math.max(1, ...days.map((day) => day.focusSeconds + day.breakSeconds));

  return (
    <div className="cycle-chart" role="group" aria-label="Foco e descanso nos últimos 7 dias">
      <div className="cycle-chart-legend" aria-hidden="true">
        <span><i className="is-focus" />foco</span>
        <span><i className="is-break" />descanso</span>
      </div>
      {days.map((day) => {
        const total = day.focusSeconds + day.breakSeconds;
        return (
          <div
            key={day.key}
            className="cycle-chart-row"
            title={`${day.weekday} ${day.label}: foco ${minutes(day.focusSeconds)}, descanso ${minutes(day.breakSeconds)}`}
          >
            <span className="cycle-chart-label">{day.weekday} {day.label}</span>
            <span className="cycle-chart-track">
              <span className="cycle-chart-fill is-focus" style={{ width: `${(day.focusSeconds / max) * 100}%` }} />
              <span className="cycle-chart-fill is-break" style={{ width: `${(day.breakSeconds / max) * 100}%` }} />
            </span>
            <strong className="cycle-chart-value">{total ? minutes(total) : '–'}</strong>
          </div>
        );
      })}
    </div>
  );
}
