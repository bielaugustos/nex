import { describe, expect, it, vi } from 'vitest';
import { nativeNoticeTag, notifyNativeOnDevice, trimNativeNotices } from '../nativeNotifications.js';

describe('30.13 native banner consolidation', () => {
  it('uses stable tags for the same rule, but distinct tags for other rules', () => {
    const a = { category: 'habits', id: 'event-1', title: 'Regra: Design', action: 'start' };
    expect(nativeNoticeTag(a)).toBe(nativeNoticeTag({ ...a, id: 'event-2' }));
    expect(nativeNoticeTag(a)).not.toBe(nativeNoticeTag({ ...a, title: 'Regra: Estudo' }));
  });
  it('replaces older focus session banners', () => {
    expect(nativeNoticeTag({ category: 'focus', id: 's1' }))
      .toBe(nativeNoticeTag({ category: 'focus', id: 's2' }));
  });
  it('trims older rule banners while preserving the other category', async () => {
    const notices = Array.from({ length: 5 }, (_, i) => ({
      tag: `nexo-local-habit:${i}`, timestamp: i, close: vi.fn(), data: {},
    }));
    const focus = { tag: 'nexo-local-focus:1', close: vi.fn(), data: {} };
    await trimNativeNotices({ getNotifications: async () => [...notices, focus] }, 'habits');
    expect(notices.filter((n) => n.close.mock.calls.length)).toHaveLength(2);
    expect(focus.close).not.toHaveBeenCalled();
  });
  it('still sends if getNotifications is unavailable', async () => {
    const showNotification = vi.fn().mockResolvedValue(undefined);
    const environment = { isSecureContext: true, Notification: { permission: 'granted' },
      navigator: { serviceWorker: { ready: Promise.resolve({ showNotification }) } } };
    expect(await notifyNativeOnDevice({ category: 'focus', id: 'session', title: 'Fim' }, null, environment)).toBe(true);
  });
});
