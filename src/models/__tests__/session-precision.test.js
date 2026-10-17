import { describe, it, expect } from 'vitest';
import { createSession } from '../session.js';
import { sessionMinutes } from '../../lib/analytics.js';

describe('precisão e vínculo das sessões', () => {
  it('registra 42 segundos sem arredondar para um minuto', () => {
    const session = createSession({
      title: 'Teste',
      actualSeconds: 42,
      focusName: 'Leitura',
      focusId: 12,
    });

    expect(session.actualSeconds).toBe(42);
    expect(session.minutes).toBe(0.7);
    expect(session.focusName).toBe('Leitura');
    expect(session.focusId).toBe(12);
    expect(sessionMinutes(session)).toBe(0.7);
  });

  it('mantém compatibilidade com sessões antigas', () => {
    expect(sessionMinutes({ minutes: 25 })).toBe(25);
  });

  it('aceita sessões com menos de um segundo', () => {
    expect(createSession({ title: 'Curta', actualSeconds: 0.5 }).actualSeconds).toBe(0.5);
  });

  it('preserva o vínculo opcional com uma atividade planejada', () => {
    expect(createSession({
      title: 'Planejada',
      planItemId: 'plan-1',
    }).planItemId).toBe('plan-1');
    expect(createSession({ title: 'Sem planejamento' })).not.toHaveProperty('planItemId');
  });
});
