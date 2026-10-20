import { describe, expect, it, vi } from 'vitest';
import {
  hasRecentRemoteFocusNotice,
  notifyNativeOnDevice,
  shouldPresentLocalNative,
} from '../nativeNotifications.js';

describe('native notification policy 30.14.7', () => {
  it('does not present a local notice while the app is visible', async () => {
    const environment = {
      isSecureContext: true,
      document: { visibilityState: 'visible' },
      Notification: { permission: 'granted' },
      navigator: { serviceWorker: { ready: Promise.resolve({ showNotification: vi.fn() }) } },
    };
    expect(shouldPresentLocalNative(environment)).toBe(false);
    expect(await notifyNativeOnDevice({ category: 'habits', title: 'Regra' }, vi.fn(), environment)).toBe(false);
  });

  it('allows local notices while the app is hidden', () => {
    expect(shouldPresentLocalNative({ document: { visibilityState: 'hidden' } })).toBe(true);
  });

  it('detects a recent remote focus notice', async () => {
    const registration = {
      getNotifications: vi.fn(async () => [{
        tag: 'nexo-push-focus',
        timestamp: 100_000,
        data: { category: 'focus' },
      }]),
    };
    await expect(hasRecentRemoteFocusNotice(registration, 160_000)).resolves.toBe(true);
    await expect(hasRecentRemoteFocusNotice(registration, 221_000)).resolves.toBe(false);
  });
});
