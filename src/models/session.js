const validCategories = ['Fundação', 'Escrita', 'Estudo', 'Programação'];

export function createSession(data) {
  const {
    id,
    timestamp = Date.now(),
    title,
    category = 'Fundação',
    allowedCategories = [],
    note = '',
    minutes = 1,
    rating = null,
    actualSeconds,
    focusName = null,
    focusId = null,
    focusColor = null,
    planItemId = null,
    bookTitle = null,
    bookChapter = null,
    bookPageStart = null,
    bookPageEnd = null,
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
    minutes: Number.isFinite(Number(actualSeconds)) && Number(actualSeconds) >= 0
      ? Number((Number(actualSeconds) / 60).toFixed(4))
      : Math.max(1, Math.round(minutes)),
    ...(Number.isFinite(Number(actualSeconds)) && actualSeconds != null && Number(actualSeconds) >= 0
      ? { actualSeconds: Math.round(Number(actualSeconds) * 1000) / 1000 } : {}),
    ...(focusName ? { focusName } : {}),
    ...(focusId != null ? { focusId } : {}),
    ...(focusColor ? { focusColor } : {}),
    ...(planItemId ? { planItemId } : {}),
    ...(bookTitle ? { bookTitle: String(bookTitle).trim() } : {}),
    ...(bookChapter ? { bookChapter: String(bookChapter).trim() } : {}),
    ...(bookPageStart != null && bookPageStart !== '' && Number.isFinite(Number(bookPageStart))
      ? { bookPageStart: Number(bookPageStart) } : {}),
    ...(bookPageEnd != null && bookPageEnd !== '' && Number.isFinite(Number(bookPageEnd))
      ? { bookPageEnd: Number(bookPageEnd) } : {}),
    rating: rating === null || rating === undefined || rating === ''
      ? null
      : (Number.isInteger(Number(rating)) && Number(rating) >= 1 && Number(rating) <= 5
        ? Number(rating)
        : null),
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
