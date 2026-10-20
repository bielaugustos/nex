import { describe, expect, it, vi } from 'vitest';
import {
  decodeVapidKey, pushSupport, subscribeWebPush, unsubscribeWebPush,
} from '../webPushClient.js';

describe('etapa 30.2.4 — base Web Push', () => {
  it('decodifica chaves VAPID em base64url', () => {
    expect([...decodeVapidKey('AQID')]).toEqual([1, 2, 3]);
  });

  it('exige contexto seguro, service worker, PushManager e Notification API', () => {
    expect(pushSupport({ isSecureContext: false }).ok).toBe(false);
    expect(pushSupport({
      isSecureContext: true,
      navigator: { serviceWorker: {} },
      PushManager: class {},
      Notification: class {},
    }).ok).toBe(true);
  });

  it('não solicita permissão quando o backend não está configurado', async () => {
    const requestPermission = vi.fn();
    vi.stubGlobal('Notification', { permission: 'default', requestPermission });
    vi.stubGlobal('navigator', { serviceWorker: {} });
    vi.stubGlobal('PushManager', class {});
    vi.stubGlobal('isSecureContext', true);

    await expect(subscribeWebPush({ endpoint: '', vapidPublicKey: '' }))
      .rejects.toThrow('Servidor Web Push não configurado.');
    expect(requestPermission).not.toHaveBeenCalled();
  });

  it('retorna falso ao cancelar sem inscrição local', async () => {
    vi.stubGlobal('Notification', { permission: 'granted' });
    vi.stubGlobal('navigator', {
      serviceWorker: {
        ready: Promise.resolve({
          pushManager: { getSubscription: vi.fn().mockResolvedValue(null) },
        }),
      },
    });
    vi.stubGlobal('PushManager', class {});
    vi.stubGlobal('isSecureContext', true);

    await expect(unsubscribeWebPush({ endpoint: 'http://localhost:8787' }))
      .resolves.toBe(false);
  });
});
