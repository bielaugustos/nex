export const NATIVE_SETTINGS_KEY = 'native-notification-settings';

export function formatNativeNotificationTitle(value) {
  const clean = String(value || 'Atualização').replace(/^(?:NEXO\s*[·—:-]\s*)+/i, '').trim();
  return `NEXO · ${(clean || 'Atualização').slice(0, 100)}`;
}

// Tags are stable per activity/rule, not per event ID: repeated triggers replace the old banner.
// This only affects OS notifications; the NEXO inbox keeps every individual event.
export function nativeNoticeTag(item, prefix = 'nexo-local-') {
  if (typeof item?.tag === 'string' && item.tag) return `${prefix}${item.tag}`;
  const category = ['focus', 'habits', 'journal', 'career'].includes(item?.category)
    ? item.category : 'other';
  const identity = category === 'habits'
    ? [item.title, item.focusName, item.goal, item.action].map((v) => String(v || '').trim().toLowerCase()).join('|')
    : category === 'focus' ? 'latest-completion' : String(item.id || item.title || 'event');
  let hash = 2166136261;
  for (const char of identity) {
    hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  }
  return `${prefix}${category}-${(hash >>> 0).toString(36)}`;
}

const ACTIVE_NATIVE_LIMITS = { focus: 2, habits: 3, journal: 2, career: 2 };

export async function trimNativeNotices(registration, category) {
  if (typeof registration?.getNotifications !== 'function') return;
  try {
    const notices = await registration.getNotifications();
    const relevant = notices.filter((notice) => (
      notice.tag?.startsWith('nexo-local-') || notice.tag?.startsWith('nexo-push-')
    ) && (notice.data?.category === category ||
      (category === 'habits' && notice.tag?.startsWith('nexo-local-habit:')) ||
      (category === 'focus' && notice.tag?.startsWith('nexo-local-focus:'))));
    const limit = ACTIVE_NATIVE_LIMITS[category] ?? 2;
    const ranked = relevant.map((notice, index) => ({ notice, index }))
      .sort((a, b) => (b.notice.timestamp || 0) - (a.notice.timestamp || 0) || b.index - a.index);
    ranked.slice(limit).forEach(({ notice }) => notice.close());
  } catch {
    // Notification cleanup must never prevent delivery.
  }
}

/** Native notices complement in-app toasts, including while the app is visible. */
export function shouldPresentLocalNative() {
  return true;
}

/** A recently displayed remote focus banner makes a local fallback redundant. */
export async function hasRecentRemoteFocusNotice(registration, now = Date.now()) {
  if (typeof registration?.getNotifications !== 'function') return false;
  try {
    const notices = await registration.getNotifications();
    return notices.some((notice) => {
      if (notice.data?.category !== 'focus' || !notice.tag?.startsWith('nexo-push-')) return false;
      const timestamp = Number(notice.timestamp);
      return Number.isFinite(timestamp) && timestamp > 0 && Math.abs(now - timestamp) <= 120_000;
    });
  } catch {
    return false;
  }
}

export function nativeNotificationSupport(environment = globalThis) {
  if (!environment?.isSecureContext) {
    return { supported: false, reason: 'Requer HTTPS ou localhost.' };
  }
  if (!('Notification' in environment)) {
    return { supported: false, reason: 'Este navegador não oferece Notification API.' };
  }
  return { supported: true, permission: environment.Notification.permission };
}

export function normalizeNativeSettings(value) {
  return { enabled: value?.enabled === true };
}

export function notifyNative(item, onOpen, environment = globalThis) {
  const status = nativeNotificationSupport(environment);
  if (!status.supported || environment.Notification.permission !== 'granted') return false;
  if (!item || !['focus', 'habits', 'journal', 'career'].includes(item.category)) return false;
  if (!shouldPresentLocalNative(environment)) return false;

  try {
    const notification = new environment.Notification(
      formatNativeNotificationTitle(item.title),
      {
        body: String(item.message || '').slice(0, 180),
        tag: nativeNoticeTag(item, 'nexo-'),
        icon: '/logo.svg',
        silent: false,
      },
    );
    notification.onclick = () => {
      try {
        environment.focus?.();
        onOpen?.(item);
      } finally {
        notification.close?.();
      }
    };
    return true;
  } catch {
    return false;
  }
}

// `serviceWorker.ready` never settles when no worker is registered (e.g. dev server).
function readyRegistration(environment, timeoutMs = 1500) {
  const ready = environment.navigator?.serviceWorker?.ready;
  if (!ready) return Promise.resolve(null);
  return Promise.race([ready, new Promise((resolve) => setTimeout(() => resolve(null), timeoutMs))]);
}

export async function notifyNativeOnDevice(item, onOpen, environment = globalThis) {
  const status = nativeNotificationSupport(environment);
  if (!status.supported || environment.Notification.permission !== 'granted') return false;
  if (!item || !['focus', 'habits', 'journal', 'career'].includes(item.category)) return false;
  if (!shouldPresentLocalNative(environment)) return false;

  try {
    const registration = await readyRegistration(environment);
    if (registration?.showNotification) {
      // Web Push may already have delivered the same focus completion.
      if (item.category === 'focus' && await hasRecentRemoteFocusNotice(registration)) return true;
      await registration.showNotification(
        formatNativeNotificationTitle(item.title),
        {
          body: String(item.message || '').slice(0, 180),
          icon: '/logo.svg',
          tag: nativeNoticeTag(item),
          renotify: true,
          silent: false,
          ...(item.actions ? { actions: item.actions } : {}),
          ...(item.type || item.payload
            ? {
              data: {
                category: item.category,
                ...(item.type ? { type: item.type } : {}),
                ...(item.payload ? { payload: item.payload } : {}),
              },
            }
            : { data: { category: item.category } }),
        },
      );
      await trimNativeNotices(registration, item.category);
      return true;
    }
  } catch {
    // Desktop Notification API remains the fallback when the worker is unavailable.
  }
  return notifyNative(item, onOpen, environment);
}
