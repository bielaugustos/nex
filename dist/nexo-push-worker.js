/* Web Push and local notification handling only: payloads never execute app actions. */
const allowed = ['focus', 'habits', 'journal', 'career'];
const boundedText = (value, limit) => (
  typeof value === 'string' ? value.trim().slice(0, limit) : ''
);

// Keep one product prefix even when the backend already includes it.
const notificationTitle = (value) => {
  const clean = String(value || 'Atualização').replace(/^(?:NEXO\s*[·—:-]\s*)+/i, '').trim();
  return `NEXO · ${(clean || 'Atualização').slice(0, 90)}`;
};

// Keep a small number of relevant OS banners; the in-app history remains untouched.
const nativeLimit = { focus: 2, habits: 3, journal: 2, career: 2 };
const hashTag = (value) => {
  let hash = 2166136261;
  for (const char of String(value).toLowerCase()) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  return (hash >>> 0).toString(36);
};
const pushTag = (payload) => {
  if (payload.category === 'focus' && String(payload.id || '').startsWith('focus-')) return 'nexo-push-focus-latest';
  if (payload.category === 'habits') return `nexo-push-habits-${hashTag(payload.title || 'rule')}`;
  return `nexo-push-${String(payload.id || 'event').slice(0, 80)}`;
};
async function trimPushNotices(category) {
  try {
    const notices = await self.registration.getNotifications();
    const matching = notices.filter((n) =>
      (n.tag?.startsWith('nexo-push-') || n.tag?.startsWith('nexo-local-'))
      && (n.data?.category === category ||
        (category === 'habits' && n.tag?.startsWith('nexo-local-habit:')) ||
        (category === 'focus' && n.tag?.startsWith('nexo-local-focus:'))));
    matching.map((notice, index) => ({ notice, index }))
      .sort((a, b) => (b.notice.timestamp || 0) - (a.notice.timestamp || 0) || b.index - a.index)
      .slice(nativeLimit[category] ?? 2)
      .forEach(({ notice }) => notice.close());
  } catch { /* Cleanup is best effort. */ }
}

self.addEventListener('push', (event) => {
  let payload = {};
  try {
    payload = event.data?.json() || {};
  } catch {
    return;
  }

  if (!allowed.includes(payload.category)) return;

  const title = notificationTitle(boundedText(payload.title, 120));
  const body = boundedText(payload.body, 170);
  if (!body) return;
  const isFocusCompletion = payload.category === 'focus'
    && /conclu|finaliz|finished|complete/i.test(
      `${payload.type || ''} ${payload.event || ''} ${payload.title || ''}`,
    );
  const displayTitle = isFocusCompletion ? '▶ NEXO · Foco concluído' : title;
  event.waitUntil((async () => {
    if (payload.id && String(payload.id).startsWith('focus-')) {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      if (windows.some((client) => client.focused)) return;
    }
    await self.registration.showNotification(displayTitle, {
    body,
    icon: '/logo-192.png',
    ...(isFocusCompletion ? {
      badge: '/logo-192.png',
      actions: [
        { action: 'proximo', title: '▶ próximo bloco' },
        { action: 'pausa', title: '◼ pausar' },
      ],
    } : {}),
    tag: isFocusCompletion ? 'foco-end' : pushTag(payload),
    renotify: true,
    silent: false,
    data: {
      category: payload.category,
      url: isFocusCompletion ? '/foco' : '/',
    },
    });
    await trimPushNotices(payload.category);
  })());
});

self.addEventListener('notificationclick', (event) => {
  const tag = event.notification.tag || '';
  if (!tag.startsWith('nexo-push-') && !tag.startsWith('nexo-local-')) return;
  event.notification.close();
  const data = event.notification.data || {};
  if (data.type === 'nexo-native-test') {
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
        client.postMessage({
          type: 'NEXO_NATIVE_ACTION',
          action: event.action || 'open',
          payload: data.payload || null,
        });
      }
    })());
    return;
  }
  const category = event.notification.data?.category;
  if (!allowed.includes(category)) return;
  const target = new URL(event.notification.data?.url || self.registration.scope, self.registration.scope);
  if (!event.notification.data?.url) target.searchParams.set('nexoPushCategory', category);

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
