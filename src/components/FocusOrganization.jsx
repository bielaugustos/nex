import React from 'react';
import {
  ArrowCounterClockwise, Bell, CalendarBlank, Check, Clock, Eye, EyeSlash, Flag, Gear,
} from '@phosphor-icons/react';
import { localDate, shiftDate } from '../models/plan.js';
import { useStored } from '../hooks/useStored';

const cards = [
  {
    key: 'today',
    title: 'hoje',
    subtitle: 'tarefas do dia · planejamento',
    color: '#ff701f',
    Icon: CalendarBlank,
  },
  {
    key: 'week',
    title: 'esta semana',
    subtitle: 'visão semanal',
    color: '#ffc52b',
    Icon: Clock,
  },
  {
    key: 'priority',
    title: 'priorizados',
    subtitle: 'alta urgência',
    color: '#ff6f73',
    Icon: Flag,
  },
  {
    key: 'reminders',
    title: 'lembretes',
    subtitle: '↑ via regras',
    color: '#22c55e',
    Icon: Bell,
  },
  {
    key: 'recurring',
    title: 'recorrentes',
    subtitle: 'sessões fixas',
    color: '#3b82f6',
    Icon: ArrowCounterClockwise,
  },
  {
    key: 'completed',
    title: 'concluídos',
    subtitle: '↓ vai para notas',
    color: '#a8a8ad',
    Icon: Check,
  },
];

export default function FocusOrganization({
  onOpen, editing = false, hiddenCards = [], onToggleCard, onToggleEditing,
}) {
  const [planItems] = useStored('plan-items', []);
  const [rules] = useStored('rules', []);
  const today = localDate();
  const weekEnd = shiftDate(today, 6);
  const items = Array.isArray(planItems) ? planItems : [];
  const safeRules = Array.isArray(rules) ? rules : [];
  const hiddenCardSet = new Set(Array.isArray(hiddenCards) ? hiddenCards : []);
  const pending = items.filter((item) => !item?.completed);
  const counts = {
    today: pending.filter((item) => item.date === today).length,
    week: pending.filter((item) => item.date >= today && item.date <= weekEnd).length,
    priority: pending.filter((item) => item.priority === 'alta').length,
    reminders: safeRules.filter((rule) => rule?.enabled !== false && rule?.action === 'reminder').length,
    recurring: pending.filter((item) => item.repeat).length,
    completed: items.filter((item) => item?.completed).length,
  };
  const visibleCards = editing ? cards : cards.filter(({ key }) => !hiddenCardSet.has(key));

  return (
    <section className="focus-home-organization" aria-labelledby="focus-home-organization-title">
      <div className="focus-home-section-head">
        <button
          type="button"
          className="focus-home-gear"
          onClick={onToggleEditing}
          aria-label={editing ? 'Concluir seleção de cards de organização' : 'Selecionar cards para ocultar'}
          title={editing ? 'Concluir seleção de cards de organização' : 'Selecionar cards para ocultar'}
          aria-pressed={editing}
          aria-controls="focus-home-organization-grid"
        >
          <Gear size={16} aria-hidden="true" />
        </button>
        <h2 id="focus-home-organization-title" className="focus-home-organization-title">organizar</h2>
      </div>
      <div id="focus-home-organization-grid" className={`focus-home-organization-grid${editing ? ' is-editing' : ''}`}>
        {visibleCards.map(({ key, title, subtitle, color, Icon }) => {
          const hidden = hiddenCardSet.has(key);
          return (
            <button
              key={key}
              type="button"
              className={`focus-home-organization-card${key === 'reminders' && counts[key] > 0 ? ' is-highlighted' : ''}${editing ? ' is-configuring' : ''}${hidden ? ' is-hidden' : ''}`}
              style={{ '--organization-color': color }}
              aria-pressed={editing ? !hidden : undefined}
              aria-label={editing ? `${hidden ? 'Mostrar' : 'Ocultar'} card ${title}` : undefined}
              onClick={() => (editing ? onToggleCard?.(key) : onOpen?.(key))}
            >
              <span className="focus-home-organization-icon" aria-hidden="true">
                <Icon size={28} weight={key === 'completed' ? 'bold' : 'regular'} />
              </span>
              <strong>{counts[key]}</strong>
              <span className="focus-home-organization-copy">
                <b>{title}</b>
                <small>{subtitle}</small>
              </span>
              {editing && (
                <span className="focus-home-organization-visibility" aria-hidden="true">
                  {hidden ? <EyeSlash size={14} /> : <Eye size={14} />}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}
