import React from 'react';
import { ChartLineUp } from '@phosphor-icons/react';

export default function WeeklyStats({ hours, trend, bars, activity = [] }) {
  return (
    <div className="weekly">
      <div className="weekly-head">
        <b>Atenção Semanal</b>
        <ChartLineUp size={18} />
      </div>
      <div className="weekly-number">
        {hours.toFixed(1)} <small>h</small>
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
