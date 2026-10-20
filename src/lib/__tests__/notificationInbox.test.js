import { describe, expect, it } from 'vitest';
import {
  historyNotifications, inboxNotifications, unreadNotifications, updateNotification,
} from '../notificationCenter.js';

const make = (id) => ({
  id,
  category: 'focus',
  title: 'Teste',
  message: '',
  createdAt: 100,
});

describe('NEXO Notifications — ações reais', () => {
  it('adiar remove da caixa até vencer o prazo sem perder o registro', () => {
    const items = updateNotification([make('x')], 'x', { snoozedUntil: 5000 });
    expect(inboxNotifications(items, 1000)).toHaveLength(0);
    expect(historyNotifications(items, 1000)).toHaveLength(1);
    expect(inboxNotifications(items, 5000)).toHaveLength(1);
  });

  it('dispensar permite restauração sem alterar conteúdo', () => {
    const archived = updateNotification([make('x')], 'x', {
      dismissed: true,
      read: true,
    });
    expect(unreadNotifications(archived)).toBe(0);
    const restored = updateNotification(archived, 'x', { dismissed: false });
    expect(inboxNotifications(restored)).toHaveLength(1);
    expect(restored[0].title).toBe('Teste');
  });
});
