export const NOTIFICATION_LIMIT = 75;

export function normalizeNotifications(input) {
  if (!Array.isArray(input)) return [];
  return input
    .filter((item) => (
      item
      && typeof item.id === 'string'
      && typeof item.title === 'string'
      && typeof item.category === 'string'
      && typeof item.createdAt === 'number'
    ))
    .slice(0, NOTIFICATION_LIMIT)
    .map((item) => ({
      ...item,
      read: item.read === true,
      dismissed: item.dismissed === true,
      snoozedUntil: Number.isFinite(item.snoozedUntil) && item.snoozedUntil > 0
        ? item.snoozedUntil
        : 0,
    }));
}

export function addNotification(previous, item) {
  const current = normalizeNotifications(previous);
  if (current.some((notification) => notification.id === item.id)) return current;
  return normalizeNotifications([item, ...current]);
}

export function updateNotification(previous, id, patch) {
  const allowed = {
    ...(Object.prototype.hasOwnProperty.call(patch, 'read') ? { read: patch.read === true } : {}),
    ...(Object.prototype.hasOwnProperty.call(patch, 'snoozedUntil')
      ? {
        snoozedUntil: Number.isFinite(patch.snoozedUntil) && patch.snoozedUntil > 0
          ? patch.snoozedUntil
          : 0,
      }
      : {}),
    ...(Object.prototype.hasOwnProperty.call(patch, 'dismissed')
      ? { dismissed: patch.dismissed === true }
      : {}),
  };
  return normalizeNotifications(previous).map((item) => (
    item.id === id ? { ...item, ...allowed } : item
  ));
}

export function unreadNotifications(input) {
  return normalizeNotifications(input)
    .filter((item) => !item.dismissed && !item.read)
    .length;
}

export function inboxNotifications(input, now = Date.now()) {
  return normalizeNotifications(input)
    .filter((item) => !item.dismissed && item.snoozedUntil <= now);
}

export function historyNotifications(input, now = Date.now()) {
  return normalizeNotifications(input)
    .filter((item) => item.dismissed || item.snoozedUntil > now);
}
