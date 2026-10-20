export const NATIVE_SETTINGS_KEY = 'native-notification-settings';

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

  try {
    const notification = new environment.Notification(
      `NEXO · ${String(item.title).slice(0, 100)}`,
      {
        body: String(item.message || '').slice(0, 180),
        tag: `nexo-${String(item.id).slice(0, 120)}`,
        icon: '/logo.png',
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

export async function notifyNativeOnDevice(item, onOpen, environment = globalThis) {
  const status = nativeNotificationSupport(environment);
  if (!status.supported || environment.Notification.permission !== 'granted') return false;
  if (!item || !['focus', 'habits', 'journal', 'career'].includes(item.category)) return false;

  try {
    const registration = await environment.navigator?.serviceWorker?.ready;
    if (registration?.showNotification) {
      await registration.showNotification(
        `NEXO · ${String(item.title || '').slice(0, 100)}`,
        {
          body: String(item.message || '').slice(0, 180),
          icon: '/logo.png',
          tag: `nexo-local-${String(item.id || 'event').slice(0, 100)}`,
          data: { category: item.category },
        },
      );
      return true;
    }
  } catch {
    // Desktop Notification API remains the fallback when the worker is unavailable.
  }
  return notifyNative(item, onOpen, environment);
}
