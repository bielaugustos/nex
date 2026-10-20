import { notificationPriority, NOTICE_PRIORITY } from './notificationPriority.js';

/** Only routine interruptions wait. Completion and confirmation stay visible. */
export function shouldDeferDuringFocus(notice, focusTimer) {
  return Boolean(focusTimer?.running && !focusTimer?.finished)
    && notificationPriority(notice) < NOTICE_PRIORITY.high;
}

/** Deliver deferred notices once, excluding ones already read/dismissed. */
export function releaseDeferredNotices(items, ids, limit = 3) {
  if (!Array.isArray(items) || !Array.isArray(ids)) return [];
  const queued = new Set(ids);
  return items.filter((item) => queued.has(item.id) && !item.read && !item.dismissed)
    .slice(0, limit);
}
