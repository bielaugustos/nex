export const NOTIFICATION_CATEGORIES = new Set(['focus', 'habits', 'journal', 'career']);
const NATIVE_ACTIONS = new Set(['open', 'dismiss', 'snooze']);

const boundedText = (value, limit) => {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, limit);
};

export function normalizeNativeActionMessage(data) {
  if (!data || data.type !== 'NEXO_NATIVE_ACTION') return null;
  const payload = data.payload;
  if (!payload || !NOTIFICATION_CATEGORIES.has(payload.category)) return null;

  const title = boundedText(payload.title, 120);
  const message = boundedText(payload.message, 280);
  if (!title || !message) return null;

  return {
    action: NATIVE_ACTIONS.has(data.action) ? data.action : 'open',
    payload: {
      category: payload.category,
      title,
      message,
    },
  };
}
