const MAX_TITLE = 120;
const MAX_BODY = 10000;

export function createDiaryEntry(
  input,
  now = Date.now(),
  id,
) {
  const title = String(input?.title ?? '').trim();
  const body = String(input?.body ?? '').trim();
  if (!title || title.length > MAX_TITLE) {
    throw new Error('Título deve conter entre 1 e 120 caracteres.');
  }
  if (!body || body.length > MAX_BODY) {
    throw new Error('Anotação deve conter entre 1 e 10000 caracteres.');
  }
  if (!Number.isFinite(now)) throw new Error('Data inválida.');
  return {
    id: id === undefined ? createDiaryEntryId(now) : id,
    title,
    body,
    createdAt: now,
    updatedAt: now,
  };
}

function createDiaryEntryId(now) {
  const cryptoApi = typeof globalThis === 'undefined' ? null : globalThis.crypto;
  return cryptoApi && typeof cryptoApi.randomUUID === 'function'
    ? cryptoApi.randomUUID()
    : `${now}-${Math.random().toString(36).slice(2)}`;
}

export function updateDiaryEntry(entries, id, changes, now = Date.now()) {
  if (!entries.some((entry) => entry.id === id)) throw new Error('Anotação não encontrada.');
  return entries.map((entry) => {
    if (entry.id !== id) return entry;
    const updated = createDiaryEntry({
      title: changes.title ?? entry.title,
      body: changes.body ?? entry.body,
    }, now, entry.id);
    return { ...entry, title: updated.title, body: updated.body, updatedAt: now };
  });
}

export function sortedDiaryEntries(entries) {
  return [...(Array.isArray(entries) ? entries : [])]
    .filter((entry) => (
      entry
      && typeof entry.id === 'string'
      && typeof entry.title === 'string'
      && typeof entry.body === 'string'
    ))
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}
