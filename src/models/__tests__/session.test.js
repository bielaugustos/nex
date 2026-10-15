import { describe, it, expect } from 'vitest';
import { createSession, formatWhen, validCategories } from '../session.js';

describe('createSession', () => {
  it('cria uma sessão válida com campos padrão', () => {
    const session = createSession({
      timestamp: 1700000000000,
      title: 'Teste de foco',
    });
    expect(session.title).toBe('Teste de foco');
    expect(session.category).toBe('Programação');
    expect(session.note).toBe('');
    expect(session.minutes).toBe(1);
    expect(session.id).toBe(1700000000000);
  });

  it('lança erro quando title é omitido', () => {
    expect(() => createSession({})).toThrow('Session requires a valid title');
  });

  it('lança erro para categoria inválida', () => {
    expect(() => createSession({ title: 'x', category: 'Inválida' })).toThrow(
      'Invalid category'
    );
  });

  it('garante minutos mínimos de 1', () => {
    const session = createSession({ title: 'x', minutes: 0 });
    expect(session.minutes).toBe(1);
  });

  it('arredonda minutos para inteiro', () => {
    const session = createSession({ title: 'x', minutes: 3.7 });
    expect(session.minutes).toBe(4);
  });
});

describe('formatWhen', () => {
  it('formata como HOJE quando a data é hoje', () => {
    const now = Date.now();
    const result = formatWhen(now);
    expect(result.startsWith('HOJE')).toBe(true);
  });

  it('formata como ONTEM quando a data é ontem', () => {
    const yesterday = Date.now() - 24 * 60 * 60 * 1000;
    const result = formatWhen(yesterday);
    expect(result.startsWith('ONTEM')).toBe(true);
  });

  it('formata data completa para dias anteriores', () => {
    const oldDate = Date.now() - 5 * 24 * 60 * 60 * 1000;
    const result = formatWhen(oldDate);
    expect(result.startsWith('HOJE')).toBe(false);
    expect(result.startsWith('ONTEM')).toBe(false);
  });
});

describe('validCategories', () => {
  it('contém as quatro categorias de objetivo', () => {
    expect(validCategories).toEqual(['Programação', 'Escrita', 'Estudo', 'Design']);
  });
});
