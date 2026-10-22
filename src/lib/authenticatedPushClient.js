import { scopedStorage } from './accountStorage32_3_3.js';
import { decodeVapidKey, pushSupport } from './webPushClient.js';
import { normalizeNotificationPreferences } from './notificationPreferences.js';
import { getPushBearer33_2 } from './pushBearer33_2.js'; // NEXO_33_2_AUTH_GATE

const prefix = '/api/push';

async function request(path, method = 'GET', data) {
  const bearer = await getPushBearer33_2();
  const response = await fetch(`${prefix}${path}`, {
    method,
    credentials: 'same-origin',
    headers: {
      Authorization: `Bearer ${bearer}`,
      ...(data === undefined ? {} : { 'Content-Type': 'application/json' }),
    },
    ...(data === undefined ? {} : { body: JSON.stringify(data) }),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || `Erro HTTP ${response.status}`);
  return payload;
}

export const currentSession = () => request('/session');
export const connectInvite = () => Promise.reject(
  new Error('Convites antigos foram desativados; use login Supabase.'),
);
export const endSession = () => Promise.reject(
  new Error('Para desconectar, saia da conta Supabase.'),
);
export const listDevices = () => request('/devices');

const localPreferences = () => {
  let stored = {};
  try {
    stored = JSON.parse(scopedStorage().getItem('nexo_notification-preferences') || '{}');
  } catch {
    stored = {};
  }
  return {
    ...normalizeNotificationPreferences(stored),
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
  };
};

export async function registerDevice() {
  const supported = pushSupport();
  if (!supported.ok) throw new Error(supported.reason);

  const { vapidPublicKey } = await request('/config');
  if (!vapidPublicKey) throw new Error('Servidor Web Push sem chave pública.');
  if (Notification.permission !== 'granted') {
    if (await Notification.requestPermission() !== 'granted') {
      throw new Error('Permissão não concedida.');
    }
  }

  const registration = await navigator.serviceWorker.ready;
  let subscription = await registration.pushManager.getSubscription();
  const created = !subscription;
  if (!subscription) {
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: decodeVapidKey(vapidPublicKey),
    });
  }

  try {
    return await request('/subscriptions', 'POST', {
      subscription: subscription.toJSON(),
      preferences: localPreferences(),
    });
  } catch (error) {
    if (created) await subscription.unsubscribe().catch(() => {});
    throw error;
  }
}

export function updateDevicePreferences(deviceId) {
  return request('/devices/preferences', 'PATCH', {
    deviceId,
    preferences: localPreferences(),
  });
}

export const sendDeviceTest = (deviceId) => request('/devices/test', 'POST', { deviceId });

export const listRemoteReminders = () => request('/devices/reminders');

export const saveRemoteReminder = (input) => request('/devices/reminders', 'PUT', input);

async function localDeviceId(endpoint) {
  if (!globalThis.crypto?.subtle || !endpoint) return '';
  const bytes = new TextEncoder().encode(endpoint);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(digest)]
    .map((value) => value.toString(16).padStart(2, '0'))
    .join('')
    .slice(0, 24);
}

export async function removeDevice(deviceId) {
  const result = await request('/subscriptions', 'DELETE', { deviceId });
  if (!result.removed) return result;

  const registration = await navigator.serviceWorker.ready;
  const subscription = await registration.pushManager.getSubscription();
  if (subscription && (await localDeviceId(subscription.endpoint)) === deviceId) {
    await subscription.unsubscribe();
  }
  return result;
}

/** Synchronize this browser's focus window; absence of a subscription is a no-op. */
export async function syncDeviceFocusWindow(until) {
  if (typeof navigator === 'undefined' || !navigator.serviceWorker?.ready) return false;
  const registration = await navigator.serviceWorker.ready;
  const subscription = await registration.pushManager?.getSubscription();
  if (!subscription) return false;
  const deviceId = await localDeviceId(subscription.endpoint);
  if (!deviceId) return false;
  await request('/devices/focus-window', 'PUT', { deviceId, until });
  return true;
}
