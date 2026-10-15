const validCategories = ['Programação', 'Escrita', 'Estudo', 'Design'];

export function createSession(data) {
  const {
    id,
    timestamp = Date.now(),
    title,
    category = 'Programação',
    allowedCategories = [],
    note = '',
    minutes = 1,
    rating = 3,
  } = data;

  if (!title || typeof title !== 'string') {
    throw new Error('Session requires a valid title');
  }
  if (![...validCategories, ...allowedCategories].includes(category)) {
    throw new Error(`Invalid category: ${category}`);
  }

  return {
    id: id || timestamp,
    timestamp: Number(timestamp),
    title: title.trim(),
    category,
    note: note.trim(),
    minutes: Math.max(1, Math.round(minutes)),
    rating: Math.min(5, Math.max(1, Math.round(Number(rating) || 3))),
  };
}

export function formatWhen(timestamp, locale = 'pt-BR') {
  const date = new Date(timestamp);
  const now = new Date();
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);

  const time = date.toLocaleTimeString(locale, {
    hour: '2-digit',
    minute: '2-digit',
  });

  const isToday = date.toDateString() === now.toDateString();
  const isYesterday = date.toDateString() === yesterday.toDateString();

  if (isToday) return `HOJE · ${time}`;
  if (isYesterday) return `ONTEM · ${time}`;
  return `${date.toLocaleDateString(locale)} · ${time}`;
}

export { validCategories };
