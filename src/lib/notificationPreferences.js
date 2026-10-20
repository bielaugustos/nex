export const NOTIFICATION_PREFERENCES_KEY = 'notification-preferences';
export const NOTIFICATION_CATEGORIES = ['focus', 'habits', 'journal', 'career'];

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

export function normalizeNotificationPreferences(raw) {
  const data = raw && typeof raw === 'object' ? raw : {};
  const normalized = {
    categories: Object.fromEntries(
      NOTIFICATION_CATEGORIES.map((category) => [
        category,
        data.categories?.[category] !== false,
      ]),
    ),
    quietEnabled: data.quietEnabled === true,
    quietStart: HHMM.test(data.quietStart) ? data.quietStart : '22:00',
    quietEnd: HHMM.test(data.quietEnd) ? data.quietEnd : '07:00',
  };
  if (
    Object.prototype.hasOwnProperty.call(data, 'journalReminder')
    || Object.prototype.hasOwnProperty.call(data, 'careerMatches')
    || Object.prototype.hasOwnProperty.call(data, 'careerMinScore')
    || Object.prototype.hasOwnProperty.call(data, 'frequency')
  ) {
    return {
      ...normalized,
      journalReminder: data.journalReminder === true,
      careerMatches: data.careerMatches === true,
      careerMinScore: ['any', 'high'].includes(data.careerMinScore)
        ? data.careerMinScore
        : 'high',
      frequency: ['instant', 'daily'].includes(data.frequency)
        ? data.frequency
        : 'instant',
    };
  }
  return normalized;
}

const parseMinutes = (value) => Number(value.slice(0, 2)) * 60 + Number(value.slice(3, 5));

export function isQuietTime(preferences, date = new Date()) {
  const normalized = normalizeNotificationPreferences(preferences);
  if (!normalized.quietEnabled) return false;

  const time = date.getHours() * 60 + date.getMinutes();
  const start = parseMinutes(normalized.quietStart);
  const end = parseMinutes(normalized.quietEnd);
  if (start === end) return true;
  return start < end
    ? time >= start && time < end
    : time >= start || time < end;
}

export function canDisplayNativeNotice(preferences, category, date = new Date()) {
  const normalized = normalizeNotificationPreferences(preferences);
  return NOTIFICATION_CATEGORIES.includes(category)
    && normalized.categories[category]
    && !isQuietTime(normalized, date);
}

export function allowEventNotice(preferences, item, existing = [], at = Date.now()) {
  const settings = normalizeNotificationPreferences(preferences);
  if (!item?.category || !settings.categories[item.category]) return false;
  if (settings.frequency !== 'daily') return true;
  const day = new Date(at).toLocaleDateString('en-CA');
  return !existing.some((other) => (
    other.category === item.category
    && new Date(other.createdAt).toLocaleDateString('en-CA') === day
  ));
}
