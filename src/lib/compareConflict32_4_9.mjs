/** Comparação somente leitura de conflitos; nunca altera fila ou Supabase. */
import { readOperations } from './syncQueue32_4_5.mjs';

const TABLE = {
  notes: 'nexo_diary_entries',
  sessions: 'nexo_sessions',
};
const KEY = {
  notes: 'nexo_diary-entries',
  sessions: 'nexo_sessions',
};

async function verify(client, userId) {
  const { data, error } = await client.auth.getUser();
  if (error || data?.user?.id?.toLowerCase() !== userId.toLowerCase()) {
    throw new Error('Sessão alterada: comparação interrompida.');
  }
}

export function compareValues(local, remote) {
  const left = local && typeof local === 'object' && !Array.isArray(local) ? local : {};
  const right = remote && typeof remote === 'object' && !Array.isArray(remote) ? remote : {};
  return [...new Set([...Object.keys(left), ...Object.keys(right)])]
    .sort()
    .filter((field) => JSON.stringify(left[field]) !== JSON.stringify(right[field]))
    .map((field) => ({
      field,
      local: left[field] ?? null,
      remote: right[field] ?? null,
    }));
}

export async function compareQueuedConflict({
  client,
  storage,
  userId,
  category,
  recordId,
  scopedStorage,
  accountScope,
}) {
  if (!Object.hasOwn(TABLE, category)) throw new Error('Categoria inválida.');
  if (
    !client?.auth?.getUser
    || typeof scopedStorage !== 'function'
    || typeof accountScope !== 'function'
  ) {
    throw new Error('Dependência de segurança ausente.');
  }

  const owner = accountScope(userId);
  if (owner === 'guest' || owner !== userId.toLowerCase()) {
    throw new Error('Conta inválida.');
  }

  await verify(client, owner);
  const queue = readOperations(storage, owner);
  const row = queue.find((item) => item.category === category && item.recordId === recordId);
  if (!row || !['conflict', 'needs_review'].includes(row.status)) {
    throw new Error('Operação não requer revisão.');
  }

  const raw = scopedStorage(storage, owner).getItem(KEY[category]);
  const list = raw == null ? [] : JSON.parse(raw);
  if (!Array.isArray(list)) throw new Error('Registros locais inválidos.');
  const local = list.find((item) => item?.id === recordId) ?? null;

  const { data, error } = await client
    .from(TABLE[category])
    .select('id,user_id,record_data,revision,updated_at,deleted_at')
    .eq('user_id', owner)
    .eq('id', recordId)
    .maybeSingle();
  if (error) throw new Error(`Consulta remota falhou: ${error.message}`);

  await verify(client, owner);
  const fresh = readOperations(storage, owner).find(
    (item) => item.category === category && item.recordId === recordId,
  );
  if (
    !fresh
    || fresh.updatedAt !== row.updatedAt
    || fresh.status !== row.status
    || fresh.operation !== row.operation
  ) {
    throw new Error('A pendência mudou durante a leitura.');
  }
  if (data && data.user_id !== owner) throw new Error('Proprietário remoto inesperado.');

  return {
    category,
    recordId,
    localOperation: row.operation,
    baseRevision: row.baseRevision,
    remoteRevision: data?.revision ?? null,
    remoteDeleted: Boolean(data?.deleted_at),
    remoteExists: Boolean(data),
    localExists: Boolean(local),
    differences: compareValues(local, data?.record_data ?? null),
  };
}
