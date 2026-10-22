/** NEXO 32.3.1 — sync contract only. No network, no automatic writes.
 * The queue is scoped to a verified Supabase user ID and stored separately
 * from the application's existing local data. Do not store credentials here.
 */
export const SYNC_SCHEMA_VERSION = 1;
export const SYNC_NAMESPACE = 'nexo:sync:v1';
export const SYNC_CATEGORIES = Object.freeze({
  sessions: Object.freeze({ localKey: 'nexo_sessions', table: 'nexo_sessions' }),
  notes: Object.freeze({ localKey: 'nexo_diary-entries', table: 'nexo_diary_entries' }),
});

const MAX_QUEUE = 1000;
const USER_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function requireUser(userId) {
  if (!USER_ID.test(userId || '')) throw new Error('Identidade invalida: confirme a conta Supabase.');
  return userId.toLowerCase();
}

function requireCategory(category) {
  if (!Object.prototype.hasOwnProperty.call(SYNC_CATEGORIES, category)) {
    throw new Error('Categoria de sincronizacao desconhecida.');
  }
}

function requireRecord(record) {
  if (
    !record
    || typeof record !== 'object'
    || Array.isArray(record)
    || typeof record.id !== 'string'
    || !record.id.trim()
    || record.id.length > 180
  ) {
    throw new Error('Registro sem identificador estavel.');
  }
  return record.id;
}

function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.keys(value).sort().map((key) => [key, canonical(value[key])]));
  }
  return value;
}

export function stableRecordSignature(record) {
  return JSON.stringify(canonical(record));
}

export function queueStorageKey(userId) {
  return `${SYNC_NAMESPACE}:queue:${requireUser(userId)}`;
}

export function makeChange({
  userId,
  category,
  record,
  operation = 'upsert',
  baseSignature = null,
  createdAt = new Date().toISOString(),
}) {
  const ownerId = requireUser(userId);
  requireCategory(category);
  const recordId = requireRecord(record);
  if (!['upsert', 'delete'].includes(operation)) throw new Error('Operacao invalida.');
  if (Number.isNaN(Date.parse(createdAt))) throw new Error('Data invalida.');
  return {
    schemaVersion: SYNC_SCHEMA_VERSION,
    ownerId,
    category,
    recordId,
    operation,
    // Keep an immutable copy. The queue must not silently change when React state changes.
    record: operation === 'delete' ? null : JSON.parse(JSON.stringify(record)),
    signature: operation === 'delete' ? null : stableRecordSignature(record),
    baseSignature,
    createdAt,
    status: 'pending',
  };
}

export function readQueue(storage, userId) {
  const raw = storage.getItem(queueStorageKey(userId));
  if (!raw) return [];
  const parsed = JSON.parse(raw);
  if (
    !Array.isArray(parsed)
    || parsed.length > MAX_QUEUE
    || parsed.some((item) => (
      item.ownerId !== requireUser(userId)
      || item.schemaVersion !== SYNC_SCHEMA_VERSION
      || !SYNC_CATEGORIES[item.category]
      || !['upsert', 'delete'].includes(item.operation)
    ))
  ) {
    throw new Error('Fila invalida: nenhuma sincronizacao deve ser executada.');
  }
  return parsed;
}

export function enqueueChange(storage, change) {
  if (
    change?.schemaVersion !== SYNC_SCHEMA_VERSION
    || change?.ownerId !== requireUser(change.ownerId)
  ) {
    throw new Error('Alteracao invalida.');
  }
  requireCategory(change.category);
  const queue = readQueue(storage, change.ownerId);
  const key = `${change.category}:${change.recordId}`;
  const position = queue.findIndex((item) => `${item.category}:${item.recordId}` === key);
  // Preserve the original base signature so a later write still detects conflicts.
  const next = { ...change, baseSignature: position >= 0 ? queue[position].baseSignature : change.baseSignature };
  if (position >= 0) queue.splice(position, 1);
  queue.push(next);
  if (queue.length > MAX_QUEUE) throw new Error('Fila cheia: exporte os dados antes de continuar.');
  storage.setItem(queueStorageKey(change.ownerId), JSON.stringify(queue));
  return queue.length;
}

export function compareWithServer(change, remoteRecord, remoteBaseSignature = null) {
  if (!change || change.schemaVersion !== SYNC_SCHEMA_VERSION) throw new Error('Alteracao invalida.');
  if (remoteRecord && String(remoteRecord.id) !== change.recordId) throw new Error('Registro remoto diferente.');
  if (!remoteRecord && change.operation === 'delete') return 'already-deleted';
  if (!remoteRecord && change.baseSignature !== null) return 'conflict-remote-deleted';
  if (!remoteRecord) return 'new';
  const remoteSignature = stableRecordSignature(remoteRecord);
  if (change.operation === 'upsert' && remoteSignature === change.signature) return 'same';
  // Absence of an authoritative baseline is NOT permission to overwrite a server record.
  if (change.baseSignature === null) return 'conflict-unverified-baseline';
  if (remoteBaseSignature !== null && change.baseSignature !== remoteBaseSignature) return 'conflict-version';
  if (change.baseSignature !== remoteSignature) return 'conflict-changed';
  return change.operation === 'delete' ? 'candidate-delete' : 'candidate-update';
}

export function listLocalCandidates(storage, category) {
  requireCategory(category);
  const raw = storage.getItem(SYNC_CATEGORIES[category].localKey);
  if (raw === null) return [];
  const records = JSON.parse(raw);
  if (!Array.isArray(records)) throw new Error('Dados locais inesperados; exporte um backup.');
  records.forEach(requireRecord);
  return records;
}
