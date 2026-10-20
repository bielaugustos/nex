import { describe, expect, it, vi } from 'vitest';
import {
  nativeNotificationSupport, normalizeNativeSettings, notifyNative,
} from '../nativeNotifications.js';

const secureEnvironment = (permission = 'granted') => ({
  isSecureContext: true,
  Notification: class {
    static permission = permission;
    static instances = [];

    close = vi.fn();

    constructor(title, options) {
      this.title = title;
      this.options = options;
      this.constructor.instances.push(this);
    }
  },
  focus: vi.fn(),
});

describe('etapa 30.2.2 — Notification API', () => {
  it('normaliza a preferência nativa sem ativá-la por padrão', () => {
    expect(normalizeNativeSettings(null)).toEqual({ enabled: false });
    expect(normalizeNativeSettings({ enabled: true })).toEqual({ enabled: true });
  });

  it('exige contexto seguro e suporte do navegador', () => {
    expect(nativeNotificationSupport({ isSecureContext: false }).supported).toBe(false);
    expect(nativeNotificationSupport(secureEnvironment()).supported).toBe(true);
  });

  it('não envia aviso sem permissão concedida ou para categoria inválida', () => {
    const environment = secureEnvironment('denied');
    expect(notifyNative({ id: 'x', category: 'focus', title: 'T', message: 'M' }, null, environment)).toBe(false);
    expect(notifyNative({ id: 'x', category: 'unknown', title: 'T', message: 'M' }, null, secureEnvironment())).toBe(false);
  });

  it('envia aviso e retorna à área correspondente ao clicar', () => {
    const environment = secureEnvironment();
    const onOpen = vi.fn();
    expect(notifyNative({
      id: 'habit:1', category: 'habits', title: 'Regra', message: 'Atenção',
    }, onOpen, environment)).toBe(true);
    const notification = environment.Notification.instances[0];
    notification.onclick();
    expect(environment.focus).toHaveBeenCalledOnce();
    expect(onOpen).toHaveBeenCalledWith({
      id: 'habit:1', category: 'habits', title: 'Regra', message: 'Atenção',
    });
    expect(notification.close).toHaveBeenCalledOnce();
  });
});
