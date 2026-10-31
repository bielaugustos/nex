import React from 'react';
import { cycleHistorySummary } from '../lib/cycleHistory.js';
import '../styles/sessionHistorySummary.css';

export default function CycleHistorySummary({
  cycleHistory,
  cycleEnabled,
  routineId,
  routineFocusCount,
}) {
  const routineHistory = (Array.isArray(cycleHistory) ? cycleHistory : [])
    .filter((event) => event.routineId === routineId);
  const summary = cycleHistorySummary(routineHistory);
  const focusCount = Math.max(1, Number(routineFocusCount) || 1);
  const registeredCycles = Math.floor(summary.focusCount / focusCount);
  const currentFocusCount = summary.focusCount % focusCount;

  if (!cycleEnabled || summary.focusCount < 1) return null;

  return (
    <p className="session-history-line cycle-history-line" aria-label="Resumo do histórico de ciclos">
      <span className="session-history-label">
        {registeredCycles > 0 ? `${registeredCycles} ciclos registrados` : 'ciclos registrados'}
      </span>
      <i aria-hidden="true">•</i>
      <span>
        {currentFocusCount > 0
          ? `${currentFocusCount} de ${focusCount} focos concluídos`
          : '0 focos concluídos'}
      </span>
      <i aria-hidden="true">•</i>
      <span>{summary.completedBreaks} pausas concluídas</span>
    </p>
  );
}
