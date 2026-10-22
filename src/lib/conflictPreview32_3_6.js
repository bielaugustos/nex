/** NEXO 32.3.6 — read-only conflict audit. No remote updates, deletes or upserts. */
import { accountScope, scopedStorage } from './accountStorage32_3_3.js';

const TYPES = Object.freeze({
  sessions: { table: 'nexo_sessions', key: 'nexo_sessions' },
  notes: { table: 'nexo_diary_entries', key: 'nexo_diary-entries' },
});

function stable(value) {
  if (Array.isArray(value)) return value.map(stable);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.keys(value).sort().map((key) => [key, stable(value[key])]));
  }
  return value;
}

export const samePayload = (a, b) => JSON.stringify(stable(a)) === JSON.stringify(stable(b));

function canonicalNote(value) {
  return {
    id: String(value.id),
    title: String(value.title ?? ''),
    body: String(value.body ?? value.content ?? ''),
    createdAt: value.createdAt ?? null,
    updatedAt: value.updatedAt ?? value.createdAt ?? null,
  };
}

function canonicalSession(value) {
  // Comparing record_data avoids conflating DB transport columns with local model.
  // Different keys or values intentionally produce a conflict for human review.
  return stable(value);
}

export function classifyRecord({ local, remote, category }) {
  if (!TYPES[category]) throw new Error('Categoria inválida.');
  if (!local && !remote) return 'absent';
  if (!local) return 'remote-only';
  if (!remote) return 'local-only';
  if (String(local.id) !== String(remote.id)) throw new Error('IDs incompatíveis.');
  const normalize = category === 'notes' ? canonicalNote : canonicalSession;
  return samePayload(normalize(local), normalize(remote)) ? 'identical' : 'conflict';
}

function localRecords(storage, userId, category) {
  const raw = scopedStorage(storage, userId).getItem(TYPES[category].key);
  const rows = raw ? JSON.parse(raw) : [];
  if (!Array.isArray(rows) || rows.length > 5000) throw new Error('Lista local inválida.');
  const output = new Map();
  for (const row of rows) {
    if (!row || typeof row.id !== 'string' || !row.id || output.has(row.id)) {
      throw new Error('ID local inválido ou duplicado.');
    }
    output.set(row.id, row);
  }
  return output;
}

async function verify(client, userId) {
  const { data, error } = await client.auth.getUser();
  if (error || data?.user?.id?.toLowerCase() !== userId) {
    throw new Error('Sessão alterada. Diagnóstico cancelado.');
  }
}

/** Read-only snapshot: status is advisory, never authorization to overwrite. */
export async function previewConflicts({
  client,
  storage,
  userId,
  category,
  pageSize = 200,
}) {
  const owner = accountScope(userId);
  if (owner === 'guest') throw new Error('Entre na sua conta.');
  if (!TYPES[category]) throw new Error('Categoria inválida.');
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 500) {
    throw new Error('Página inválida.');
  }
  await verify(client, owner);
  const local = localRecords(storage, owner, category);
  const remote = new Map();

  for (let offset = 0; offset <= 10000; offset += pageSize) {
    const { data, error } = await client.from(TYPES[category].table)
      .select('id,record_data')
      .eq('user_id', owner)
      .order('id')
      .range(offset, offset + pageSize - 1);
    if (error || !Array.isArray(data)) throw new Error('Falha ao consultar dados remotos.');
    for (const row of data) {
      if (
        !row
        || typeof row.id !== 'string'
        || remote.has(row.id)
        || !row.record_data
        || typeof row.record_data !== 'object'
        || Array.isArray(row.record_data)
      ) {
        throw new Error('Registro remoto inconsistente.');
      }
      remote.set(row.id, row.record_data);
    }
    if (data.length < pageSize) break;
    if (offset + pageSize > 10000) {
      throw new Error('Volume remoto excede limite seguro de inspeção.');
    }
  }

  await verify(client, owner);
  const items = [...new Set([...local.keys(), ...remote.keys()])]
    .sort()
    .map((id) => ({
      id,
      status: classifyRecord({
        local: local.get(id),
        remote: remote.get(id),
        category,
      }),
    }));
  const totals = Object.fromEntries(
    ['identical', 'conflict', 'local-only', 'remote-only']
      .map((status) => [status, items.filter((item) => item.status === status).length]),
  );
  return {
    category,
    userId: owner,
    totals,
    items,
    readonly: true,
  };
}

/** Local deletion should become a tombstone only after a verified server baseline exists.
 * This function proposes metadata; it does not persist or delete anything.
 */
export function proposeTombstone({ id, baseSignature, now = new Date().toISOString() }) {
  if (
    typeof id !== 'string'
    || !id
    || typeof baseSignature !== 'string'
    || !baseSignature
    || !Number.isFinite(Date.parse(now))
  ) {
    throw new Error('Exclusão sem versão-base verificada não permitida.');
  }
  return Object.freeze({
    id,
    baseSignature,
    deletedAt: now,
    status: 'proposed',
    remoteDeleteAuthorized: false,
  });
}
