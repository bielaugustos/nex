/** Processamento explícito e insert-only da fila local. Sem trabalho em background. */
import { readOperations, transitionOperation } from './syncQueue32_4_5.mjs';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const TABLE = { notes: 'nexo_diary_entries', sessions: 'nexo_sessions' };

async function verify(client, id) {
  const { data, error } = await client.auth.getUser();
  if (error || !data?.user || data.user.id.toLowerCase() !== id) {
    throw new Error('Sessão mudou ou não pôde ser verificada.');
  }
}

function pendingMatch(storage, userId, row) {
  return readOperations(storage, userId).find((item) => (
    item.category === row.category
    && item.recordId === row.recordId
    && item.updatedAt === row.updatedAt
    && item.status === 'pending'
    && item.operation === 'upsert'
    && item.baseRevision == null
  ));
}

export async function processSupervisedQueue({
  client,
  storage,
  userId,
  confirmation,
  preview,
  limit = 20,
}) {
  if (confirmation !== 'CONFIRMO_INSERCOES') throw new Error('Confirmação explícita necessária.');
  if (!UUID.test(userId || '')) throw new Error('Conta inválida.');
  if (!Number.isInteger(limit) || limit < 1 || limit > 20) throw new Error('Limite inválido.');
  if (typeof preview !== 'function') throw new Error('Prévia segura indisponível.');

  const owner = userId.toLowerCase();
  await verify(client, owner);
  const snapshot = readOperations(storage, owner)
    .filter((row) => row.status === 'pending')
    .slice(0, limit);
  const results = [];

  for (const row of snapshot) {
    await verify(client, owner);
    const stillSame = readOperations(storage, owner).some((item) => (
      item.category === row.category
      && item.recordId === row.recordId
      && item.updatedAt === row.updatedAt
      && item.status === 'pending'
    ));
    if (!stillSame) {
      results.push({ id: row.recordId, status: 'changed' });
      continue;
    }

    const needsReview = row.operation !== 'upsert' || row.baseRevision !== null;
    if (needsReview) {
      transitionOperation(
        storage,
        owner,
        row.category,
        row.recordId,
        'needs_review',
        { reason: 'Edição ou exclusão exige revisão remota' },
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
      if (
        view.userId !== owner
        || view.table !== TABLE[row.category]
        || !Array.isArray(view.newRows)
        || !Array.isArray(view.existingIds)
      ) {
        throw new Error('Prévia incompatível.');
      }
      if (!pendingMatch(storage, owner, row)) {
        results.push({ id: row.recordId, status: 'changed' });
        continue;
      }
      if (view.existingIds.includes(row.recordId)) {
        transitionOperation(
          storage,
          owner,
          row.category,
          row.recordId,
          'needs_review',
          { reason: 'Registro remoto existente; comparação necessária' },
        );
        results.push({ id: row.recordId, status: 'needs_review' });
        continue;
      }

      const payload = view.newRows.find((item) => item.id === row.recordId);
      if (!payload || payload.user_id !== owner) {
        transitionOperation(
          storage,
          owner,
          row.category,
          row.recordId,
          'needs_review',
          { reason: 'Registro local indisponível ou inválido' },
        );
        results.push({ id: row.recordId, status: 'needs_review' });
        continue;
      }

      await verify(client, owner);
      if (!pendingMatch(storage, owner, row)) {
        results.push({ id: row.recordId, status: 'changed' });
        continue;
      }

      const { data, error } = await client
        .from(view.table)
        .insert(payload)
        .select('id')
        .single();
      if (error) {
        if (error.code === '23505') {
          transitionOperation(
            storage,
            owner,
            row.category,
            row.recordId,
            'needs_review',
            { reason: 'Registro criado simultaneamente na nuvem' },
          );
          results.push({ id: row.recordId, status: 'needs_review' });
          continue;
        }
        const connection = /network|fetch|timeout|connection|offline/i.test(error.message || '');
        transitionOperation(
          storage,
          owner,
          row.category,
          row.recordId,
          connection ? 'awaiting_connection' : 'needs_review',
          {
            reason: connection
              ? 'Falha de conexão; repetir manualmente'
              : 'Erro do servidor; conferir antes de repetir',
          },
        );
        results.push({
          id: row.recordId,
          status: connection ? 'awaiting_connection' : 'needs_review',
        });
        continue;
      }
      if (data?.id !== payload.id) throw new Error('Supabase não confirmou o ID inserido.');

      const current = readOperations(storage, owner).find((item) => (
        item.category === row.category && item.recordId === row.recordId
      ));
      if (current?.updatedAt === row.updatedAt && current.status === 'pending') {
        transitionOperation(
          storage,
          owner,
          row.category,
          row.recordId,
          'confirmed',
          { remoteConfirmed: true },
        );
        results.push({ id: row.recordId, status: 'confirmed' });
      } else {
        results.push({ id: row.recordId, status: 'changed_after_send' });
      }
    } catch (error) {
      results.push({ id: row.recordId, status: 'stopped', message: error.message });
      break;
    }
  }

  return { processed: results.length, results };
}
