import React from 'react';
import { Gear, PlusCircle } from '@phosphor-icons/react';
import FocusPagination from './FocusPagination.jsx';

export default function GoalSelector({ goals, goal, onSelect, onNewGoal, onManageGoals }) {
  const [page, setPage] = React.useState(0);
  const pageSize = 3;
  const pages = Math.max(1, Math.ceil(goals.length / pageSize));
  const visibleGoals = goals.slice(page * pageSize, (page + 1) * pageSize);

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
        <h3>OBJETIVO DA SESSÃO</h3>
        <button type="button" onClick={onManageGoals} aria-label="Ajustar objetivos" title="Ajustar objetivos">
          <Gear size={16} />
        </button>
      </div>
      <div className="chips centered">
        {visibleGoals.map((item) => {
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
      <FocusPagination
        pages={pages}
        page={page}
        onChange={setPage}
        label="Paginação das atividades"
      />
    </div>
  );
}
