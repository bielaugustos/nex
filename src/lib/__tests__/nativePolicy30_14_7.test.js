import { describe, expect, it, vi } from 'vitest';
import {
  hasRecentRemoteFocusNotice,
  notifyNativeOnDevice,
  shouldPresentLocalNative,
} from '../nativeNotifications.js';

describe('native notification policy 30.14.7', () => {
  it('presents a native notice while the app is visible', async () => {
    const showNotification = vi.fn().mockResolvedValue(undefined);
    const environment = {
      isSecureContext: true,
      document: { visibilityState: 'visible' },
      Notification: { permission: 'granted' },
      navigator: { serviceWorker: { ready: Promise.resolve({ showNotification }) } },
    };
    expect(shouldPresentLocalNative(environment)).toBe(true);
    expect(await notifyNativeOnDevice({ category: 'habits', title: 'Regra' }, vi.fn(), environment)).toBe(true);
    expect(showNotification).toHaveBeenCalled();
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
