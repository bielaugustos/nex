import React from 'react';
import { ChartLineUp } from '@phosphor-icons/react';

export default function WeeklyStats({ seconds = 0, trend, bars, activity = [] }) {
  const totalSeconds = Math.max(0, Math.round(seconds));
  const formattedDuration = `${Math.floor(totalSeconds / 3600)}h ${Math.floor((totalSeconds % 3600) / 60)}m ${String(totalSeconds % 60).padStart(2, '0')}s`;

  return (
    <div className="weekly">
      <div className="weekly-head">
        <b>Atenção Semanal</b>
        <ChartLineUp size={18} />
      </div>
      <div className="weekly-number">
        {formattedDuration}
        {trend && <em>{trend}</em>}
      </div>
      <div className="bars">
        {bars.map((h, i) => (
          <span
            key={i}
            className={activity[i] ? 'highlight' : ''}
            style={{ height: h }}
          />
        ))}
      </div>
    </div>
  );
}
