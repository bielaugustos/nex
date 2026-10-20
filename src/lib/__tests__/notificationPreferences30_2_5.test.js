import { describe, expect, it } from 'vitest';
import {
  canDisplayNativeNotice, isQuietTime, normalizeNotificationPreferences,
} from '../notificationPreferences.js';

const dateAt = (hours, minutes) => new Date(2026, 9, 20, hours, minutes, 0, 0);

describe('etapa 30.2.5 — preferências de notificações', () => {
  it('ativa todas as categorias por padrão e normaliza horários', () => {
    expect(normalizeNotificationPreferences({
      categories: { focus: false },
      quietStart: 'invalid',
      quietEnd: '08:30',
    })).toEqual({
      categories: {
        focus: false,
        habits: true,
        journal: true,
        career: true,
      },
      quietEnabled: false,
      quietStart: '22:00',
      quietEnd: '08:30',
    });
  });

  it('filtra somente a emissão nativa da categoria desativada', () => {
    const preferences = { categories: { habits: false } };
    expect(canDisplayNativeNotice(preferences, 'focus')).toBe(true);
    expect(canDisplayNativeNotice(preferences, 'habits')).toBe(false);
    expect(canDisplayNativeNotice(preferences, 'unknown')).toBe(false);
  });

  it('respeita silêncio em janela normal e atravessando meia-noite', () => {
    expect(isQuietTime({
      quietEnabled: true,
      quietStart: '22:00',
      quietEnd: '07:00',
    }, dateAt(23, 0))).toBe(true);
    expect(isQuietTime({
      quietEnabled: true,
      quietStart: '22:00',
      quietEnd: '07:00',
    }, dateAt(6, 59))).toBe(true);
    expect(isQuietTime({
      quietEnabled: true,
      quietStart: '09:00',
      quietEnd: '12:00',
    }, dateAt(11, 59))).toBe(true);
    expect(isQuietTime({
      quietEnabled: true,
      quietStart: '09:00',
      quietEnd: '12:00',
    }, dateAt(12, 0))).toBe(false);
  });

  it('trata início e fim iguais como silêncio contínuo', () => {
    expect(isQuietTime({
      quietEnabled: true,
      quietStart: '08:00',
      quietEnd: '08:00',
    }, dateAt(14, 0))).toBe(true);
  });
});
