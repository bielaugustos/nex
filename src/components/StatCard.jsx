import React from 'react';

export default function StatCard({ label, value, unit, suffix }) {
  return (
    <div className="stat">
      <span>{label}</span>
      <strong>
        {value}
        {unit && <small>{unit}</small>}
        {suffix && <small>{suffix}</small>}
      </strong>
    </div>
  );
}
