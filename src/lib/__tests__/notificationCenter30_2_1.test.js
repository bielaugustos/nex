import { describe, expect, it } from 'vitest';
import {
  addNotification, normalizeNotifications, unreadNotifications, updateNotification,
} from '../notificationCenter.js';

const notification = (overrides = {}) => ({
  id: 'focus:session-1',
  category: 'focus',
  title: 'Sessão concluída',
  message: 'Revise seu progresso.',
  createdAt: 100,
  read: false,
  dismissed: false,
  ...overrides,
});

describe('etapa 30.2.1 — central de notificações', () => {
  it('normaliza listas, ignora entradas inválidas e limita o histórico', () => {
    const input = Array.from({ length: 80 }, (_, index) => notification({ id: `item-${index}` }));
    expect(normalizeNotifications([null, { id: 'incompleta' }, ...input])).toHaveLength(75);
    expect(normalizeNotifications(input)[0].id).toBe('item-0');
  });

  it('não duplica avisos com o mesmo id', () => {
    expect(addNotification([notification()], notification())).toHaveLength(1);
  });

  it('conta somente avisos visíveis e não lidos', () => {
    expect(unreadNotifications([
      notification(),
      notification({ id: 'read', read: true }),
      notification({ id: 'dismissed', dismissed: true }),
    ])).toBe(1);
  });

  it('atualiza somente os estados permitidos', () => {
    const result = updateNotification([notification()], 'focus:session-1', {
      read: true,
      dismissed: true,
      title: 'não alterar',
    });
    expect(result[0]).toMatchObject({ read: true, dismissed: true });
    expect(result[0].title).toBe('Sessão concluída');
  });
});
