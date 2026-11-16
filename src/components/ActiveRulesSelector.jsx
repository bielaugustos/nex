import React from 'react';

export default function ActiveRulesSelector({ rules, onToggle, onNewRule }) {
  return (
    <section className="active-rules-selector" aria-label="Regras ativas">
      <div className="goal-title active-rules-title">
        <div className="goal-heading">
          <h3>regras ativas</h3>
        </div>
      </div>
      <div className="active-rules-chips">
        {rules.map((rule) => {
          const isActive = rule.enabled;
          return (
            <button
              key={rule.id}
              type="button"
              className={`chip goal-standard${isActive ? ' selected' : ''}`}
              style={{ '--goal-color': '#ff7015' }}
              aria-pressed={isActive}
              onClick={() => onToggle(rule.id)}
            >
              <span>{rule.name.toLocaleLowerCase('pt-BR')}</span>
            </button>
          );
        })}
        <button type="button" className="chip goal-new" onClick={onNewRule}>
          nova regra
        </button>
      </div>
    </section>
  );
}
