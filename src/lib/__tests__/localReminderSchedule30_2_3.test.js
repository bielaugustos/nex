import { describe, expect, it } from 'vitest';
import {
  dueReminders, inQuietHours, normalizeReminderSettings,
} from '../localReminderSchedule.js';

const dateAt = (hours, minutes) => new Date(2026, 9, 20, hours, minutes, 0, 0);

describe('etapa 30.2.3 — lembretes locais', () => {
  it('mantém os lembretes desativados e normaliza horários inválidos', () => {
    expect(normalizeReminderSettings({
      enabled: true,
      focusTime: '25:90',
      quietStart: null,
    })).toMatchObject({
      enabled: true,
      focusTime: '09:00',
      quietStart: '22:00',
    });
    expect(dueReminders({}, dateAt(9, 0))).toEqual([]);
  });

  it('gera no máximo um lembrete por categoria e dia até 59 minutos depois', () => {
    const settings = {
      enabled: true,
      focus: true,
      focusTime: '09:00',
      quietEnabled: false,
    };
    const first = dueReminders(settings, dateAt(9, 59));
    expect(first).toHaveLength(1);
    expect(dueReminders(settings, dateAt(10, 0))).toEqual([]);
    expect(dueReminders(settings, dateAt(9, 30), first)).toEqual([]);
  });

  it('respeita silêncio incluindo intervalos que atravessam a meia-noite', () => {
    const settings = normalizeReminderSettings({
      enabled: true,
      focus: true,
      focusTime: '07:00',
      quietEnabled: true,
      quietStart: '22:00',
      quietEnd: '08:00',
    });
    expect(inQuietHours(settings, dateAt(23, 0))).toBe(true);
    expect(inQuietHours(settings, dateAt(7, 59))).toBe(true);
    expect(dueReminders(settings, dateAt(7, 30))).toEqual([]);
    expect(dueReminders(settings, dateAt(8, 0))).toEqual([]);
  });

  it('gera novamente em outro dia e permite categorias independentes', () => {
    const settings = {
      enabled: true,
      focus: true,
      habits: true,
      focusTime: '09:00',
      habitTime: '19:00',
      quietEnabled: false,
    };
    const reminders = dueReminders(settings, dateAt(19, 30));
    expect(reminders.map((item) => item.category)).toEqual(['habits']);
    const nextDay = new Date(2026, 9, 21, 9, 0, 0, 0);
    expect(dueReminders(settings, nextDay).map((item) => item.id)).toEqual([
      'reminder:focus:2026-10-21',
    ]);
  });

  it('preserva modo e objetivo no lembrete de foco', () => {
    const reminders = dueReminders({
      enabled: true,
      focus: true,
      focusTime: '09:00',
      habits: false,
      quietEnabled: false,
    }, dateAt(9, 15), [], {
      focusName: 'Leitura',
      goal: 'Escrita',
      focusColor: '#8b5cf6',
      goalColor: '#ec4899',
    });

    expect(reminders[0]).toMatchObject({
      category: 'focus',
      focusName: 'Leitura',
      goal: 'Escrita',
      accentColor: '#8b5cf6',
      goalColor: '#ec4899',
    });
  });
});
