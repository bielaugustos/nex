export const REMINDER_SETTINGS_KEY = 'local-reminder-settings';

const validTime = (value, fallback) => (
  typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value)
    ? value
    : fallback
);

export function normalizeReminderSettings(raw) {
  return {
    enabled: raw?.enabled === true,
    focus: raw?.focus === true,
    habits: raw?.habits === true,
    focusTime: validTime(raw?.focusTime, '09:00'),
    habitTime: validTime(raw?.habitTime, '19:00'),
    quietStart: validTime(raw?.quietStart, '22:00'),
    quietEnd: validTime(raw?.quietEnd, '08:00'),
    quietEnabled: raw?.quietEnabled !== false,
  };
}

const minutes = (hhmm) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3));

export function inQuietHours(settings, date) {
  if (!settings.quietEnabled) return false;
  const now = date.getHours() * 60 + date.getMinutes();
  const start = minutes(settings.quietStart);
  const end = minutes(settings.quietEnd);
  if (start === end) return false;
  return start < end ? now >= start && now < end : now >= start || now < end;
}

const dateKey = (date) => (
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
);

export function dueReminders(raw, date = new Date(), existing = [], context = {}) {
  const settings = normalizeReminderSettings(raw);
  if (!settings.enabled || inQuietHours(settings, date)) return [];

  const currentMinutes = date.getHours() * 60 + date.getMinutes();
  const day = dateKey(date);
  const known = new Set(Array.isArray(existing) ? existing.map((item) => item.id) : []);
  const result = [];

  for (const [category, selected, when, title, message] of [
    [
      'focus',
      settings.focus,
      settings.focusTime,
      'Que tal planejar uma sessão de foco?',
      'Escolha sua prioridade e inicie quando estiver pronto.',
    ],
    [
      'habits',
      settings.habits,
      settings.habitTime,
      'Hora de revisar seus hábitos.',
      'Confira suas regras pessoais e marque o que foi realizado.',
    ],
  ]) {
    const id = `reminder:${category}:${day}`;
    const delay = currentMinutes - minutes(when);
    if (selected && delay >= 0 && delay < 60 && !known.has(id)) {
      result.push({
        id,
        category,
        title,
        message,
        ...(category === 'focus' && context.focusName ? {
          focusName: context.focusName,
          goal: context.goal || null,
          accentColor: context.focusColor || null,
          focusIcon: context.focusIcon || null,
          goalColor: context.goalColor || null,
        } : {}),
        createdAt: date.getTime(),
        read: false,
        dismissed: false,
      });
    }
  }

  return result;
}
