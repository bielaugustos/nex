import { describe, expect, it } from 'vitest';
import { pushReadiness } from '../pushReadiness.js';

describe('diagnóstico de prontidão Web Push', () => {
  it('identifica navegador seguro e PWA sem solicitar permissão', () => {
    const environment = {
      isSecureContext: true,
      PushManager: class {},
      Notification: { permission: 'default' },
      navigator: { serviceWorker: {}, standalone: true },
    };

    expect(pushReadiness(environment)).toMatchObject({
      ok: true,
      secureContext: true,
      serviceWorker: true,
      pushManager: true,
      notifications: true,
      permission: 'default',
      pwa: true,
    });
  });

  it('informa requisitos ausentes sem executar APIs de inscrição', () => {
    expect(pushReadiness({ isSecureContext: false })).toMatchObject({
      ok: false,
      secureContext: false,
      serviceWorker: false,
      pushManager: false,
      notifications: false,
      permission: 'unavailable',
      pwa: false,
    });
  });
});
