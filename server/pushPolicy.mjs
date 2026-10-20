export const CATEGORIES = Object.freeze(['focus', 'habits', 'journal', 'career']);

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

function supportedTimezone(timezone) {
  try {
    Intl.DateTimeFormat('en', { timeZone: timezone });
    return true;
  } catch {
    return false;
  }
}

export function normalizePrefs(raw) {
  const value = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  return {
    categories: Object.fromEntries(
      CATEGORIES.map((category) => [category, value.categories?.[category] === true]),
    ),
    quietEnabled: value.quietEnabled !== false,
    quietStart: HHMM.test(value.quietStart) ? value.quietStart : '22:00',
    quietEnd: HHMM.test(value.quietEnd) ? value.quietEnd : '07:00',
    timezone: typeof value.timezone === 'string'
      && value.timezone.length <= 80
      && supportedTimezone(value.timezone)
      ? value.timezone
      : 'UTC',
  };
}

const parseMinutes = (value) => Number(value.slice(0, 2)) * 60 + Number(value.slice(3, 5));

export function quietNow(preferences, at = new Date()) {
  const normalized = normalizePrefs(preferences);
  if (!normalized.quietEnabled) return false;

  const hhmm = new Intl.DateTimeFormat('en-GB', {
    timeZone: normalized.timezone,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(at);
  const now = parseMinutes(hhmm);
  const start = parseMinutes(normalized.quietStart);
  const end = parseMinutes(normalized.quietEnd);

  if (start === end) return true;
  return start < end
    ? now >= start && now < end
    : now >= start || now < end;
}

export function allowedToSend(preferences, category, at = new Date()) {
  const normalized = normalizePrefs(preferences);
  return CATEGORIES.includes(category)
    && normalized.categories[category]
    && !quietNow(normalized, at);
}

export function validSubscription(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return false;
  try {
    const url = new URL(raw.endpoint);
    return url.protocol === 'https:'
      && url.username === ''
      && url.password === ''
      && url.hash === ''
      && url.href.length <= 2048
      && typeof raw.keys?.p256dh === 'string'
      && /^[A-Za-z0-9_-]{30,256}$/.test(raw.keys.p256dh)
      && typeof raw.keys?.auth === 'string'
      && /^[A-Za-z0-9_-]{10,256}$/.test(raw.keys.auth);
  } catch {
    return false;
  }
}
