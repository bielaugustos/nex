import React from 'react';
import { ArrowRight } from '@phosphor-icons/react';
import FocusPagination from './FocusPagination.jsx';

export default function ActiveRulesSelector({ rules, onToggle, onNewRule }) {
  const [page, setPage] = React.useState(0);
  const pageSize = 3;
  const pages = Math.max(1, Math.ceil(rules.length / pageSize));
  const visibleRules = rules.slice(page * pageSize, (page + 1) * pageSize);

  React.useEffect(() => {
    setPage((current) => Math.min(current, pages - 1));
  }, [pages]);

  return (
    <section className="active-rules-selector" aria-label="Regras ativas">
      <div className="goal-title active-rules-title">
        <div className="goal-heading">
          <h3>regras ativas</h3>
          {pages > 1 && (
            <button
              type="button"
              className="goal-page-next-button"
              aria-label="Próxima página de regras"
              title="Próxima página"
              onClick={() => setPage((current) => (current + 1) % pages)}
            >
              <ArrowRight size={14} weight="bold" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
      <div className="goal-pagination active-rules-pagination">
        <div className="chips centered">
          {visibleRules.map((rule) => {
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
            novo
          </button>
        </div>
      </div>
      <FocusPagination
        pages={pages}
        page={page}
        onChange={setPage}
        label="Paginação das regras ativas"
      />
    </section>
  );
}
