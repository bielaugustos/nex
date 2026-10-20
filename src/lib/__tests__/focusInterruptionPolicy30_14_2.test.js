import { describe, expect, it } from 'vitest';
import { shouldDeferDuringFocus, releaseDeferredNotices } from '../focusInterruptionPolicy.js';

describe('30.14.2 - interrupções no modo Foco', () => {
  const active = { running: true, finished: false };
  it('adia avisos de baixa e média prioridade durante foco', () => {
    expect(shouldDeferDuringFocus({ category: 'career' }, active)).toBe(true);
    expect(shouldDeferDuringFocus({ category: 'habits', title: 'Lembrete' }, active)).toBe(true);
  });
  it('permite conclusão e confirmação importante', () => {
    expect(shouldDeferDuringFocus({ category: 'focus', title: 'Foco concluído' }, active)).toBe(false);
    expect(shouldDeferDuringFocus({ category: 'habits', action: 'checklist' }, active)).toBe(false);
  });
  it('não adia após parar ou finalizar foco', () => {
    expect(shouldDeferDuringFocus({ category: 'career' }, { running: false })).toBe(false);
    expect(shouldDeferDuringFocus({ category: 'career' }, { running: true, finished: true })).toBe(false);
  });
  it('solta apenas avisos pendentes não lidos', () => {
    const items = [{ id: 'a', read: false }, { id: 'b', read: true }, { id: 'c', dismissed: true }];
    expect(releaseDeferredNotices(items, ['a', 'b', 'c']).map((x) => x.id)).toEqual(['a']);
  });
});
