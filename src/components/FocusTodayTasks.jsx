import React from 'react';
import FocusPlanner from './FocusPlanner.jsx';

export default function FocusTodayTasks({
  planItems = [], setPlanItems, sessions = [], selectedIds = [], setSelectedIds, askCompleteId = null,
  onResolveAsk, onDateChange, period = 'dia', view = '',
}) {
  return (
    <section className="focus-home-today-list" aria-label={period === 'semana' ? 'Tarefas desta semana' : 'Tarefas de hoje'}>
      <FocusPlanner
        items={Array.isArray(planItems) ? planItems : []}
        setItems={setPlanItems}
        sessions={sessions}
        selectedIds={selectedIds}
        setSelectedIds={setSelectedIds}
        disabled={false}
        askCompleteId={askCompleteId}
        onResolveAsk={onResolveAsk}
        onDateChange={onDateChange}
        fixedPeriod={view === 'week' ? 'semana' : view === 'today' ? 'dia' : view ? '' : period}
        fixedFilter={['priority', 'recurring', 'completed'].includes(view) ? view : ''}
      />
    </section>
  );
}
