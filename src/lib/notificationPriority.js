/** NEXO 30.14.1: deterministic, local-only notification priority policy.
 * Higher numbers are more relevant. Does not change delivery, read state, or persistence.
 */
export const NOTICE_PRIORITY = Object.freeze({ low: 1, normal: 2, high: 3 });

export function notificationPriority(item) {
  if (!item || typeof item !== 'object') return NOTICE_PRIORITY.normal;
  // Completing a focus session should never get buried under routine reminders.
  if (item.category === 'focus' && /conclu[ií]d|termin|finaliz/i.test(String(item.title || '')))
    return NOTICE_PRIORITY.high;
  // A rule that requires explicit confirmation deserves attention.
  if (item.category === 'habits' && item.action === 'checklist')
    return NOTICE_PRIORITY.high;
  if (item.category === 'career' || item.category === 'journal')
    return NOTICE_PRIORITY.low;
  return NOTICE_PRIORITY.normal;
}

/** Keep most relevant current toasts, then preserve chronological display order. */
export function selectVisibleToasts(items, limit = 3) {
  if (!Array.isArray(items) || limit <= 0) return [];
  const deduped = Array.from(new Map(items.filter((item) => item?.id).map((item) => [item.id, item])).values());
  const selected = deduped.map((item, index) => ({ item, index }))
    .sort((a, b) => notificationPriority(b.item) - notificationPriority(a.item) || b.index - a.index)
    .slice(0, limit)
    .sort((a, b) => a.index - b.index);
  return selected.map(({ item }) => item);
}
