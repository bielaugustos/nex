import { vi, describe, expect, it } from 'vitest';
import { notifyNativeOnDevice } from '../nativeNotifications.js';

describe('NEXO 30.3.5 + 30.3.6', () => {
  it('usa showNotification com categoria roteável', async () => {
    const showNotification = vi.fn().mockResolvedValue(undefined);
    const environment = {
      isSecureContext: true,
      Notification: { permission: 'granted' },
      navigator: { serviceWorker: { ready: Promise.resolve({ showNotification }) } },
    };
    expect(await notifyNativeOnDevice({
      id: '1',
      category: 'focus',
      title: 'Fim',
      message: 'Feito',
    }, undefined, environment)).toBe(true);
    expect(showNotification).toHaveBeenCalledWith(
      'NEXO · Fim',
      expect.objectContaining({
        data: { category: 'focus' },
        renotify: true,
        silent: false,
      }),
    );
  });

  it('não mostra aviso sem permissão', async () => {
    const showNotification = vi.fn();
    const environment = {
      isSecureContext: true,
      Notification: { permission: 'denied' },
      navigator: { serviceWorker: { ready: Promise.resolve({ showNotification }) } },
    };
    expect(await notifyNativeOnDevice({ id: '1', category: 'focus', title: 'Fim' }, undefined, environment))
      .toBe(false);
    expect(showNotification).not.toHaveBeenCalled();
  });
});
