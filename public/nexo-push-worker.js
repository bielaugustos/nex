/* Web Push and local notification handling only: payloads never execute app actions. */
const allowed = ['focus', 'habits', 'journal', 'career'];

self.addEventListener('push', (event) => {
  let payload = {};
  try {
    payload = event.data?.json() || {};
  } catch {
    return;
  }

  if (!allowed.includes(payload.category)) return;

  const title = `NEXO · ${String(payload.title || 'Atualização').slice(0, 90)}`;
  const body = String(payload.body || '').slice(0, 170);
  event.waitUntil(self.registration.showNotification(title, {
    body,
    icon: '/logo.png',
    tag: `nexo-push-${String(payload.id || 'event').slice(0, 80)}`,
    data: { category: payload.category },
  }));
});

self.addEventListener('notificationclick', (event) => {
  const tag = event.notification.tag || '';
  if (!tag.startsWith('nexo-push-') && !tag.startsWith('nexo-local-')) return;
  event.notification.close();
  const category = event.notification.data?.category;
  if (!allowed.includes(category)) return;
  const target = new URL(self.registration.scope);
  target.searchParams.set('nexoPushCategory', category);

  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({
      type: 'window',
      includeUncontrolled: true,
    });
    const client = windows.find((item) => {
      try {
        const url = new URL(item.url);
        const scope = new URL(self.registration.scope);
        return url.origin === scope.origin && url.pathname.startsWith(scope.pathname);
      } catch {
        return false;
      }
    });
    if (client) {
      await client.focus();
      client.postMessage({ type: 'NEXO_PUSH_OPEN', category });
      return;
    }
    await self.clients.openWindow(target.href);
  })());
});
