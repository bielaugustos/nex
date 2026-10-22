/** Indicadores locais; nunca representam confirmação de alterações na nuvem. */
export const INDICATOR_CATEGORIES = Object.freeze({
  notes: 'nexo_diary-entries',
  sessions: 'nexo_sessions',
});

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function scopedCategoryKey(userId, category) {
  if (!UUID.test(userId || '')) throw new Error('Conta inválida para consultar alterações locais.');
  if (!Object.hasOwn(INDICATOR_CATEGORIES, category)) throw new Error('Categoria desconhecida.');
  return `nexo:account:${userId.toLowerCase()}:${INDICATOR_CATEGORIES[category]}`;
}

// Checksum não criptográfico, usado apenas para notar mudanças no mesmo navegador.
export function fingerprintLocal(raw) {
  if (raw == null) return 'absent';
  let hash = 2166136261;
  for (let index = 0; index < raw.length; index += 1) {
    hash ^= raw.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return `${raw.length}:${(hash >>> 0).toString(16)}`;
}

export function inspectLocal(storage, userId, category) {
  const raw = storage.getItem(scopedCategoryKey(userId, category));
  if (raw === null) return { count: 0, fingerprint: fingerprintLocal(null), problem: null };
  try {
    const value = JSON.parse(raw);
    if (!Array.isArray(value)) throw new Error('Formato inesperado');
    return { count: value.length, fingerprint: fingerprintLocal(raw), problem: null };
  } catch {
    return {
      count: null,
      fingerprint: fingerprintLocal(raw),
      problem: 'Os dados locais não estão em formato de lista. Não tente enviar antes de revisar o backup.',
    };
  }
}

export function changedSinceChecked(current, checked) {
  return checked !== null && current.fingerprint !== checked;
}
