/** Manual, insert-only upload for Focus and Notes. No automatic sync or remote overwrite. */
import { accountScope, scopedStorage } from './accountStorage32_3_3.js';

const CATEGORIES = Object.freeze({
  sessions: { key: 'nexo_sessions', table: 'nexo_sessions' },
  notes: { key: 'nexo_diary-entries', table: 'nexo_diary_entries' },
});

const date = (value) => {
  const parsed = new Date(value);
  return Number.isFinite(parsed.getTime()) ? parsed.toISOString() : null;
};
const str = (value) => (typeof value === 'string' ? value : '');

function requireCategory(category) {
  if (!Object.hasOwn(CATEGORIES, category)) throw new Error('Categoria desconhecida.');
  return CATEGORIES[category];
}

async function verified(client, expected) {
  const { data, error } = await client.auth.getUser();
  if (error || !data?.user || data.user.id.toLowerCase() !== expected) {
    throw new Error('Conta mudou ou sessão não verificada. Operação cancelada.');
  }
}

function convert(category, record, userId) {
  if (
    !record
    || typeof record !== 'object'
    || Array.isArray(record)
    || typeof record.id !== 'string'
    || !record.id.trim()
  ) {
    throw new Error('Registro sem ID estável.');
  }

  if (category === 'sessions') {
    const happened = date(record.happenedAt || record.date || record.createdAt || record.completedAt);
    const minutes = Number(record.minutes ?? (Number(record.actualSeconds) / 60));
    if (!happened || !Number.isFinite(minutes) || minutes < 0) {
      throw new Error(`Sessão ${record.id} sem data/duração válida.`);
    }
    const rating = record.rating == null ? null : Number(record.rating);
    if (rating !== null && (!Number.isInteger(rating) || rating < 1 || rating > 5)) {
      throw new Error('Avaliação inválida.');
    }
    return {
      id: record.id,
      user_id: userId,
      happened_at: happened,
      title: str(record.title || record.focusName || record.name || 'Sessão de foco'),
      category: str(record.category || 'Foco'),
      note: str(record.note),
      minutes,
      actual_seconds: record.actualSeconds == null ? null : Number(record.actualSeconds),
      rating,
      focus_name: record.focusName ?? null,
      focus_id: record.focusId ?? null,
      plan_item_id: record.planItemId ?? null,
      record_data: record,
    };
  }

  const title = str(record.title).trim();
  const body = str(record.body);
  const created = date(record.createdAt || record.date);
  const updated = date(record.updatedAt || record.createdAt || record.date);
  if (!title || title.length > 120 || body.length > 10000 || !created || !updated) {
    throw new Error(`Nota ${record.id} inválida.`);
  }
  return {
    id: record.id,
    user_id: userId,
    title,
    body,
    created_at: created,
    updated_at: updated,
    record_data: record,
  };
}

function localRows(storage, category, userId) {
  const { key } = requireCategory(category);
  const raw = scopedStorage(storage, accountScope(userId)).getItem(key);
  const value = raw === null ? [] : JSON.parse(raw);
  if (!Array.isArray(value) || value.length > 3000) {
    throw new Error('Dados locais inválidos ou excessivos.');
  }
  const ids = new Set();
  return value.map((record) => {
    const row = convert(category, record, userId);
    if (ids.has(row.id)) throw new Error(`ID local duplicado: ${row.id}`);
    ids.add(row.id);
    return row;
  });
}

/** Preview is read-only, no writes, and deliberately fails on remote query errors. */
export async function previewNewRecords({ client, storage, userId, category }) {
  const expected = accountScope(userId);
  if (expected === 'guest') throw new Error('É necessário entrar na conta.');
  const { table } = requireCategory(category);
  await verified(client, expected);
  const local = localRows(storage, category, expected);
  const remoteIds = new Set();

  // Pagination avoids silently treating a truncated listing as complete.
  for (let from = 0; ; from += 500) {
    const { data, error } = await client.from(table)
      .select('id')
      .eq('user_id', expected)
      .order('id')
      .range(from, from + 499);
    if (error) throw new Error(`Falha ao consultar ${table}: ${error.message}`);
    if (!Array.isArray(data)) throw new Error('Resposta inesperada do Supabase.');
    data.forEach((row) => remoteIds.add(String(row.id)));
    if (data.length < 500) break;
    if (from >= 9500) throw new Error('Limite de registros para prévia excedido.');
  }

  await verified(client, expected);
  return Object.freeze({
    userId: expected,
    category,
    table,
    newRows: local.filter((row) => !remoteIds.has(row.id)),
    existingIds: local.filter((row) => remoteIds.has(row.id)).map((row) => row.id),
    totalLocal: local.length,
  });
}

/** Explicit confirmation; on a race, unique violation is reported, never upserted. */
export async function uploadNewRecords({
  client,
  storage,
  userId,
  category,
  confirm,
  max = 100,
}) {
  if (confirm !== 'ENVIAR_NOVOS') throw new Error('Confirmação explícita necessária.');
  if (!Number.isSafeInteger(max) || max < 1 || max > 100) throw new Error('Limite inválido.');
  const preview = await previewNewRecords({ client, storage, userId, category });
  if (preview.newRows.length > max) {
    throw new Error(`Existem ${preview.newRows.length} registros novos; envie em lotes menores após revisar a prévia.`);
  }

  const results = [];
  for (const row of preview.newRows) {
    await verified(client, preview.userId);
    // Insert only; database primary key and RLS enforce ownership and no overwriting.
    const { error } = await client.from(preview.table).insert(row);
    if (error?.code === '23505') {
      results.push({ id: row.id, status: 'already-exists' });
      continue;
    }
    if (error) throw new Error(`Envio interrompido após ${results.length} registros: ${error.message}`);
    results.push({ id: row.id, status: 'inserted' });
  }
  return {
    inserted: results.filter((item) => item.status === 'inserted').length,
    skipped: preview.existingIds.length + results.filter((item) => item.status === 'already-exists').length,
    results,
  };
}
