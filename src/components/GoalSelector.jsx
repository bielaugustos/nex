import React from 'react';
import { ArrowRight, Gear } from '@phosphor-icons/react';
import FocusPagination from './FocusPagination.jsx';

export default function GoalSelector({ goals, goal, onSelect, onNewGoal, onManageGoals }) {
  const [page, setPage] = React.useState(0);
  const pageSize = 5;
  const pages = Math.max(1, Math.ceil(goals.length / pageSize));
  const visibleGoals = goals.slice(page * pageSize, (page + 1) * pageSize);
  const hasPagination = pages > 1;

  React.useEffect(() => {
    setPage((current) => Math.min(current, pages - 1));
  }, [pages]);

  React.useEffect(() => {
    const activeIndex = goals.findIndex((item) => item.name === goal);
    if (activeIndex >= 0) setPage(Math.floor(activeIndex / pageSize));
  }, [goal, goals]);

  return (
    <div className="goal-selector">
      <div className="goal-title">
        <div className="goal-heading">
          <h3>atividades</h3>
          {hasPagination && (
            <button
              type="button"
              className="goal-page-next-button"
              aria-label="Próxima página de objetivos"
              title="Próxima página"
              onClick={() => setPage((current) => (current + 1) % pages)}
            >
              <ArrowRight size={14} weight="bold" aria-hidden="true" />
            </button>
          )}
        </div>
        <button type="button" onClick={onManageGoals} aria-label="Ajustar objetivos" title="Ajustar objetivos">
          <Gear size={16} weight="fill" />
        </button>
      </div>
      <div className="goal-pagination">
        <div className="chips centered">
          {visibleGoals.map((item) => {
            const isActive = goal === item.name;
            return (
              <button
                key={item.id || item.name}
                className={'chip ' + (isActive ? 'selected ' : '') + 'goal-standard' + (item.name === 'Fundação' ? ' goal-foundation' : '')}
                style={{ '--goal-color': item.color }}
                onClick={() => onSelect(isActive ? null : item.name)}
              >
                <span>{item.name.toLocaleLowerCase('pt-BR')}</span>
              </button>
            );
          })}
          <button type="button" className="chip goal-new" onClick={onNewGoal}>
            novo
          </button>
        </div>
      </div>
      <FocusPagination
        pages={pages}
        page={page}
        onChange={setPage}
        label="Paginação das atividades"
      />
    </div>
  );
}
