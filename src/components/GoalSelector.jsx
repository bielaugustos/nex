import React from 'react';
import { Gear, PlusCircle } from '@phosphor-icons/react';

export default function GoalSelector({ goals, goal, onSelect, onNewGoal, onManageGoals }) {
  return (
    <div className="goal-selector">
      <div className="goal-title">
        <h3>OBJETIVO DA SESSÃO</h3>
        <button type="button" onClick={onManageGoals} aria-label="Ajustar objetivos" title="Ajustar objetivos">
          <Gear size={16} />
        </button>
      </div>
      <div className="chips centered">
        {goals.map((item) => {
          const isActive = goal === item.name;
          return (
            <button
              key={item.id || item.name}
              className={'chip ' + (isActive ? 'selected' : '')}
              style={{ '--goal-color': item.color }}
              onClick={() => onSelect(isActive ? null : item.name)}
            >
              {item.name}
            </button>
          );
        })}
        <button type="button" className="chip goal-new" onClick={onNewGoal}>
          <PlusCircle size={15} /> Novo
        </button>
      </div>
    </div>
  );
}
