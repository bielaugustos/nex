/** Reconciliação supervisionada da fila; não executa mutações remotas. */
import { readOperations, transitionOperation } from './syncQueue32_4_5.mjs';

const TABLE = Object.freeze({
  notes: 'nexo_diary_entries',
  sessions: 'nexo_sessions',
});

async function verify(client, userId) {
  if (!client?.auth?.getUser) throw new Error('Cliente de autenticação indisponível.');
  const { data, error } = await client.auth.getUser();
  if (error || data?.user?.id?.toLowerCase() !== userId.toLowerCase()) {
    throw new Error('A sessão mudou. Operação cancelada.');
  }
}

function unchanged(storage, userId, row) {
  return readOperations(storage, userId).some((item) => (
    item.category === row.category
    && item.recordId === row.recordId
    && item.updatedAt === row.updatedAt
    && item.status === row.status
    && item.operation === row.operation
  ));
}

function explanation(status) {
  return status === 'needs_review'
    ? 'Registro encontrado na nuvem ou operação ambígua: comparação manual necessária.'
    : 'Aguardando novo envio supervisionado.';
}

/** Reavalia falhas de conexão por consulta; nunca tenta inserir novamente. */
export async function reviewInterruptedQueue({
  client,
  storage,
  userId,
  preview,
  limit = 20,
}) {
  if (typeof preview !== 'function') throw new Error('Prévia remota indisponível.');
  if (!Number.isInteger(limit) || limit < 1 || limit > 20) throw new Error('Limite inválido.');

  const owner = userId.toLowerCase();
  await verify(client, owner);
  const rows = readOperations(storage, owner)
    .filter((row) => row.status === 'awaiting_connection')
    .slice(0, limit);
  const results = [];

  for (const row of rows) {
    await verify(client, owner);
    if (!unchanged(storage, owner, row)) {
      results.push({ id: row.recordId, status: 'changed' });
      continue;
    }
    if (row.operation !== 'upsert' || row.baseRevision !== null) {
      transitionOperation(
        storage,
        owner,
        row.category,
        row.recordId,
        'needs_review',
        { reason: 'Edição ou exclusão precisa de revisão manual' },
      );
      results.push({ id: row.recordId, status: 'needs_review' });
      continue;
    }

    try {
      const view = await preview({
        client,
        storage,
        userId: owner,
        category: row.category,
      });
      await verify(client, owner);
      if (
        view?.userId !== owner
        || view.table !== TABLE[row.category]
        || !Array.isArray(view.existingIds)
        || !Array.isArray(view.newRows)
      ) {
        throw new Error('Prévia incompatível.');
      }
      if (!unchanged(storage, owner, row)) {
        results.push({ id: row.recordId, status: 'changed' });
        continue;
      }

      const remoteExists = view.existingIds.includes(row.recordId);
      const validNew = view.newRows.some(
        (item) => item.id === row.recordId && item.user_id === owner,
      );
      if (!remoteExists && !validNew) {
        transitionOperation(
          storage,
          owner,
          row.category,
          row.recordId,
          'needs_review',
          { reason: 'Registro local não encontrado na prévia' },
        );
        results.push({ id: row.recordId, status: 'needs_review' });
        continue;
      }

      const next = remoteExists ? 'needs_review' : 'pending';
      transitionOperation(
        storage,
        owner,
        row.category,
        row.recordId,
        next,
        {
          reason: remoteExists
            ? 'Existe na nuvem; comparar conteúdo antes de alterar'
            : null,
        },
      );
      results.push({ id: row.recordId, status: next, detail: explanation(next) });
    } catch (error) {
      results.push({
        id: row.recordId,
        status: 'awaiting_connection',
        error: error?.message || 'Não foi possível consultar a nuvem',
      });
    }
  }

  return { reviewed: results.length, results };
}

/** Consulta somente metadados remotos de uma operação em revisão. */
export async function inspectQueuedConflict({
  client,
  storage,
  userId,
  category,
  recordId,
}) {
  if (!Object.hasOwn(TABLE, category)) throw new Error('Categoria inválida.');
  const owner = userId.toLowerCase();
  await verify(client, owner);
  const row = readOperations(storage, owner).find(
    (item) => item.category === category && item.recordId === recordId,
  );
  if (!row || !['needs_review', 'conflict'].includes(row.status)) {
    throw new Error('Operação não está em revisão.');
  }

  const { data, error } = await client
    .from(TABLE[category])
    .select('id,user_id,revision,deleted_at,updated_at')
    .eq('user_id', owner)
    .eq('id', recordId)
    .maybeSingle();
  if (error) throw new Error(`Consulta remota falhou: ${error.message}`);
  await verify(client, owner);
  if (!unchanged(storage, owner, row)) {
    throw new Error('Operação local mudou durante a consulta.');
  }
  if (data && data.user_id !== owner) throw new Error('Proprietário remoto inesperado.');

  return {
    category,
    recordId,
    localOperation: row.operation,
    baseRevision: row.baseRevision,
    remoteExists: Boolean(data),
    remoteRevision: data?.revision ?? null,
    remoteDeleted: Boolean(data?.deleted_at),
    remoteUpdatedAt: data?.updated_at ?? null,
  };
}
