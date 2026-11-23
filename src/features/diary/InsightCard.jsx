import React from 'react';
import '../../styles/insightCard.css';

export default function InsightCard({ result, onAction }) {
  if (!result || result.status === 'empty') {
    return <p className="insight-card-state">registre sessões de foco para receber observações baseadas nos seus dados.</p>;
  }
  if (result.status === 'insufficientSample') {
    return <p className="insight-card-state">ainda não há registros suficientes para sugerir padrões, continue usando o foco normalmente.</p>;
  }
  if (!result.insights.length) {
    return <p className="insight-card-state">Nenhum padrão relevante foi identificado neste período.</p>;
  }
  return (
    <div className="insight-card-list">
      {result.insights.map((insight) => (
        <article className="insight-card" key={insight.id}>
          <div className="insight-card-copy">
            <span className="insight-card-label">OBSERVAÇÃO LOCAL</span>
            <h4>{insight.title}</h4>
            <p>{insight.description}</p>
            <small>{insight.evidence} · confiança {insight.confidence}</small>
          </div>
          {insight.action && (
            <button type="button" onClick={() => onAction?.(insight.action)}>
              {insight.action.label}
            </button>
          )}
        </article>
      ))}
    </div>
  );
}
