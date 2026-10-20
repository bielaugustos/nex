const trimEndpoint = (endpoint) => String(endpoint || '').replace(/\/$/, '');

export function decodeVapidKey(base64) {
  if (typeof base64 !== 'string' || !base64) throw new Error('Chave VAPID pública ausente.');
  const text = base64.replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(text.padEnd(Math.ceil(text.length / 4) * 4, '='));
  return Uint8Array.from(raw, (character) => character.charCodeAt(0));
}

export function pushSupport(environment = globalThis) {
  if (!environment?.isSecureContext) {
    return { ok: false, reason: 'Web Push exige HTTPS ou localhost.' };
  }
  if (!environment.navigator?.serviceWorker || !('PushManager' in environment)) {
    return { ok: false, reason: 'Web Push indisponível neste navegador.' };
  }
  if (!('Notification' in environment)) {
    return { ok: false, reason: 'Notificações indisponíveis neste navegador.' };
  }
  return { ok: true };
}

export async function subscribeWebPush({ endpoint, vapidPublicKey }) {
  const support = pushSupport();
  if (!support.ok) throw new Error(support.reason);
  if (!endpoint || !vapidPublicKey) throw new Error('Servidor Web Push não configurado.');

  if (Notification.permission !== 'granted') {
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') throw new Error('Permissão de notificações não concedida.');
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
    const response = await fetch(`${trimEndpoint(endpoint)}/subscriptions`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(subscription),
    });
    if (!response.ok) throw new Error(`Servidor recusou a inscrição (${response.status}).`);
  } catch (error) {
    if (created) await subscription.unsubscribe();
    throw error;
  }
  return subscription;
}

export async function unsubscribeWebPush({ endpoint }) {
  if (!endpoint) throw new Error('Servidor Web Push não configurado.');
  const support = pushSupport();
  if (!support.ok) throw new Error(support.reason);

  const registration = await navigator.serviceWorker.ready;
  const subscription = await registration.pushManager.getSubscription();
  if (!subscription) return false;

  const response = await fetch(`${trimEndpoint(endpoint)}/subscriptions`, {
    method: 'DELETE',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ endpoint: subscription.endpoint }),
  });
  if (!response.ok) throw new Error(`Servidor recusou o cancelamento (${response.status}).`);
  await subscription.unsubscribe();
  return true;
}
