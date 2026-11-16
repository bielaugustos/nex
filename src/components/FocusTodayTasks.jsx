import React from 'react';
import FocusPlanner from './FocusPlanner.jsx';

export default function FocusTodayTasks({
  planItems = [], setPlanItems, sessions = [], selectedIds = [], setSelectedIds,
}) {
  return (
    <section className="focus-home-today-list" aria-label="Tarefas de hoje">
      <FocusPlanner
        items={Array.isArray(planItems) ? planItems : []}
        setItems={setPlanItems}
        sessions={sessions}
        selectedIds={selectedIds}
        setSelectedIds={setSelectedIds}
        disabled={false}
        askCompleteId={null}
      />
    </section>
  );
}
