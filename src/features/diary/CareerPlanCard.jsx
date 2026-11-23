import React, { useRef } from 'react';
import { CaretDown, CaretUp, CalendarPlus, NotePencil, Check } from '@phosphor-icons/react';
import { useStored } from '../../hooks/useStored';
import { hasCareerModule, independentSuggestions, planItemFromSuggestion } from '../../lib/careerModules.js';
import { createDiaryEntry } from '../../lib/diaryEntries.js';
import { normalizeProfessionalProfile, independentActionPlan } from '../../lib/jobRecords.js';
import '../../styles/careerModules.css';

/** Tab Notas · jornada independente: card discreto com a primeira ação e até 3 sugestões. */
export default function CareerPlanCard({ setEntries, setPlanItems, onNotice }) {
  const [profile] = useStored('professional-profile', normalizeProfessionalProfile({}));
  const [stored, setState] = useStored('career-plan-card', { open: false, done: [], dismissed: false });
  const state = stored && typeof stored === 'object' ? stored : {};
  const applying = useRef(new Set());
  if (!hasCareerModule(profile, 'Notas', 'plano-independente') || state?.dismissed) return null;

  const plan = independentActionPlan(profile);
  if (!plan) return null;
  const suggestions = independentSuggestions(profile);
  const done = Array.isArray(state?.done) ? state.done : [];
  const markDone = (id) => setState((current) => ({
    ...current, done: [...new Set([...(Array.isArray(current?.done) ? current.done : []), id])],
  }));

  const apply = (suggestion) => {
    // cliques repetidos antes do re-render não podem duplicar a nota/tarefa
    if (done.includes(suggestion.id) || applying.current.has(suggestion.id)) return;
    applying.current.add(suggestion.id);
    try {
      if (suggestion.kind === 'agenda') {
        setPlanItems((items) => [planItemFromSuggestion(suggestion), ...items]);
        onNotice?.('Ação adicionada à agenda para amanhã.');
      } else {
        setEntries((items) => [createDiaryEntry(suggestion.entry), ...items]);
        onNotice?.('Nota criada no seu histórico.');
      }
      markDone(suggestion.id);
    } catch (error) {
      applying.current.delete(suggestion.id);
      onNotice?.(error?.message || 'Não foi possível adicionar a sugestão.');
    }
  };

  return (
    <section className="career-plan-card" aria-label="Seu plano de atuação">
      <button
        type="button"
        className="career-plan-head"
        aria-expanded={Boolean(state.open)}
        onClick={() => setState((current) => ({ ...current, open: !current.open }))}
      >
        <span>
          <small>seu plano · primeira ação</small>
          <strong>{plan.firstAction}</strong>
        </span>
        {state.open ? <CaretUp size={16} aria-hidden="true" /> : <CaretDown size={16} aria-hidden="true" />}
      </button>
      {state.open && (
        <div className="career-plan-body">
          <ul>
            {suggestions.map((item) => {
              const isDone = done.includes(item.id);
              const Icon = isDone ? Check : item.kind === 'agenda' ? CalendarPlus : NotePencil;
              return (
                <li key={item.id}>
                  <button type="button" disabled={isDone} onClick={() => apply(item)}>
                    <Icon size={16} aria-hidden="true" />
                    <span>{item.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          <button
            type="button"
            className="career-plan-dismiss"
            onClick={() => setState((current) => ({ ...current, dismissed: true }))}
          >
            dispensar
          </button>
        </div>
      )}
    </section>
  );
}
