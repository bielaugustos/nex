/** Restauração manual de uma categoria local vazia a partir das tabelas definitivas. */
import { accountScope, scopedStorage } from './accountStorage32_3_3.js';

const CATEGORIES = Object.freeze({
  sessions: { table: 'nexo_sessions', key: 'nexo_sessions' },
  notes: { table: 'nexo_diary_entries', key: 'nexo_diary-entries' },
});

function config(category) {
  if (!Object.hasOwn(CATEGORIES, category)) throw new Error('Categoria inválida.');
  return CATEGORIES[category];
}

async function verifyIdentity(client, id) {
  const { data, error } = await client.auth.getUser();
  if (error || data?.user?.id?.toLowerCase() !== id) {
    throw new Error('A sessão mudou. Restauração cancelada.');
  }
}

function localValue(storage, owner, key) {
  const store = scopedStorage(storage, owner);
  const raw = store.getItem(key);
  if (raw === null) return { empty: true, store };
  const parsed = JSON.parse(raw);
  if (!Array.isArray(parsed)) throw new Error('Formato de dados locais inesperado.');
  return { empty: parsed.length === 0, store };
}

async function readDefinitive(client, owner, table) {
  const rows = [];
  const ids = new Set();
  const batchSize = 200;

  for (let offset = 0; offset < 10000; offset += batchSize) {
    const { data, error } = await client
      .from(table)
      .select('id,record_data,deleted_at')
      .eq('user_id', owner)
      .order('id')
      .range(offset, offset + batchSize - 1);

    if (error || !Array.isArray(data)) {
      throw new Error(`Não foi possível consultar ${table}. Confira a migração 32.3.7 e as políticas RLS.`);
    }

    for (const row of data) {
      if (!row || typeof row.id !== 'string' || ids.has(row.id)) {
        throw new Error('Registro remoto duplicado/inválido.');
      }
      ids.add(row.id);
      if (row.deleted_at != null) continue;

      const record = row.record_data;
      if (!record || typeof record !== 'object' || Array.isArray(record) || record.id !== row.id) {
        throw new Error('Conteúdo remoto inválido ou ID inconsistente.');
      }
      rows.push(record);
    }

    if (data.length < batchSize) return rows;
  }

  throw new Error('Limite seguro de leitura atingido.');
}

/** Retorna apenas contagens e nunca grava dados. */
export async function previewDefinitiveRestore({ client, storage, userId, category }) {
  const owner = accountScope(userId);
  const { table, key } = config(category);
  if (owner === 'guest') throw new Error('Login obrigatório.');

  await verifyIdentity(client, owner);
  const local = localValue(storage, owner, key);
  if (!local.empty) {
    return { category, remoteCount: null, canRestore: false, reason: 'local-not-empty' };
  }

  const rows = await readDefinitive(client, owner, table);
  await verifyIdentity(client, owner);
  return {
    category,
    remoteCount: rows.length,
    canRestore: rows.length > 0,
    reason: rows.length ? null : 'remote-empty',
  };
}

/** Restaura uma categoria vazia após confirmação explícita e nova validação. */
export async function restoreDefinitiveToEmpty({
  client,
  storage,
  userId,
  category,
  confirm,
}) {
  if (confirm !== 'RESTAURAR_CATEGORIA_VAZIA') {
    throw new Error('Confirmação explícita necessária.');
  }

  const owner = accountScope(userId);
  const { table, key } = config(category);
  if (owner === 'guest') throw new Error('Login obrigatório.');

  await verifyIdentity(client, owner);
  if (!localValue(storage, owner, key).empty) {
    throw new Error('Categoria local contém dados; restauração bloqueada.');
  }

  const rows = await readDefinitive(client, owner, table);
  if (!rows.length) return { restored: 0, category };

  await verifyIdentity(client, owner);
  const { empty, store } = localValue(storage, owner, key);
  if (!empty) throw new Error('A categoria local mudou durante a operação.');

  store.setItem(key, JSON.stringify(rows));
  return { restored: rows.length, category, reloadRequired: true };
}
