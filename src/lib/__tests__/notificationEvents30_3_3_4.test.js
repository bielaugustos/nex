import { describe, expect, it } from 'vitest';
import { careerJobNotice, journalReminderNotice } from '../notificationEvents.js';
import { allowEventNotice, normalizeNotificationPreferences } from '../notificationPreferences.js';

describe('NEXO 30.3.3 + 30.3.4', () => {
  it('lembra o Diário somente com opt-in e sem entrada hoje', () => {
    const now = new Date('2026-10-20T20:00:00');
    expect(journalReminderNotice([], now, false)).toBeNull();
    expect(journalReminderNotice([], now, true)?.category).toBe('journal');
    expect(journalReminderNotice([{ createdAt: now.getTime() }], now, true)).toBeNull();
  });

  it('só notifica vagas da comunidade com compatibilidade positiva', () => {
    const job = { id: 'x', source: 'community', title: 'Analista', company: 'Exemplo' };
    expect(careerJobNotice(job, { score: 5 })?.title).toContain('Analista');
    expect(careerJobNotice({ ...job, source: 'manual' }, { score: 5 })).toBeNull();
    expect(careerJobNotice(job, { score: 0 })).toBeNull();
  });

  it('respeita frequência e categoria configuradas', () => {
    const item = { category: 'journal', createdAt: Date.now() };
    expect(allowEventNotice({ categories: { journal: false } }, item)).toBe(false);
    expect(allowEventNotice({ frequency: 'daily' }, item, [item])).toBe(false);
    expect(normalizeNotificationPreferences({ careerMinScore: 'invalid' }).careerMinScore)
      .toBe('high');
  });
});
