import React from 'react';
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import FocusPlanner from './FocusPlanner.jsx';
import { localDate } from '../models/plan.js';

describe('FocusPlanner completed tasks', () => {
  it('shows tasks completed today in the today list even when their due date is earlier', () => {
    window.history.replaceState({}, '', '/');
    const now = Date.now();
    const yesterday = localDate(now - 24 * 60 * 60 * 1000);
    const html = renderToStaticMarkup(React.createElement(FocusPlanner, {
      items: [{
        id: 'completed-today',
        title: 'Tarefa concluída hoje',
        date: yesterday,
        completed: true,
        completedAt: now,
        createdAt: now - 24 * 60 * 60 * 1000,
        targetMinutes: 25,
        priority: 'media',
      }],
      setItems: () => {},
      sessions: [],
      selectedIds: [],
      setSelectedIds: () => {},
      disabled: false,
      fixedPeriod: 'dia',
    }));

    expect(html).toContain('concluídos (1)');
    expect(html).toContain('Tarefa concluída hoje');
  });
});
