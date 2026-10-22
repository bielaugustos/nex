/** Resolução CAS supervisionada de edições; nunca exclui registros remotos. */
import { readOperations, queueKey, transitionOperation } from './syncQueue32_4_5.mjs';
import { compareQueuedConflict } from './compareConflict32_4_9.mjs';

const TABLE = { notes: 'nexo_diary_entries', sessions: 'nexo_sessions' };
const LOCAL_KEY = { notes: 'nexo_diary-entries', sessions: 'nexo_sessions' };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const stable = (value) => JSON.stringify(value);

async function verify(client, userId) {
  const { data, error } = await client.auth.getUser();
  if (error || data?.user?.id?.toLowerCase() !== userId) {
    throw new Error('Sessão alterada; operação cancelada.');
  }
}

function current(storage, userId, row) {
  return readOperations(storage, userId).find(
    (item) => item.category === row.category && item.recordId === row.recordId,
  );
}

function sameOperation(left, right) {
  return Boolean(
    left
    && right
    && left.category === right.category
    && left.recordId === right.recordId
    && left.updatedAt === right.updatedAt
    && left.status === right.status
    && left.operation === right.operation
    && left.baseRevision === right.baseRevision,
  );
}

function localRecord(storage, userId, row, scopedStorage) {
  const raw = scopedStorage(storage, userId).getItem(LOCAL_KEY[row.category]);
  const items = raw ? JSON.parse(raw) : [];
  if (!Array.isArray(items)) throw new Error('Dados locais inesperados.');
  return items.find((item) => item?.id === row.recordId) ?? null;
}

export async function resolveQueuedConflict({
  client,
  storage,
  userId,
  category,
  recordId,
  decision,
  confirmation,
  scopedStorage,
  accountScope,
}) {
  if (
    !Object.hasOwn(TABLE, category)
    || !UUID.test(userId || '')
    || accountScope(userId) !== userId.toLowerCase()
  ) {
    throw new Error('Conta ou categoria inválida.');
  }
  const expectedConfirmation = decision === 'keep_remote'
    ? 'DESCARTAR PENDENCIA'
    : 'ENVIAR VERSAO LOCAL';
  if (!['keep_remote', 'apply_local'].includes(decision) || confirmation !== expectedConfirmation) {
    throw new Error('Confirmação explícita necessária.');
  }

  const owner = userId.toLowerCase();
  await verify(client, owner);
  const row = current(storage, owner, { category, recordId });
  if (!row || !['needs_review', 'conflict'].includes(row.status) || row.operation !== 'upsert') {
    throw new Error('Somente edições pendentes podem ser resolvidas aqui.');
  }

  const original = localRecord(storage, owner, row, scopedStorage);
  if (!original || typeof original !== 'object') throw new Error('Registro local não encontrado.');
  const originalJson = stable(original);
  const preview = await compareQueuedConflict({
    client,
    storage,
    userId: owner,
    category,
    recordId,
    scopedStorage,
    accountScope,
  });
  if (
    !sameOperation(current(storage, owner, row), row)
    || stable(localRecord(storage, owner, row, scopedStorage)) !== originalJson
  ) {
    throw new Error('Dados locais alterados; compare novamente.');
  }

  await verify(client, owner);
  if (decision === 'keep_remote') {
    const rows = readOperations(storage, owner);
    if (!sameOperation(current(storage, owner, row), row)) {
      throw new Error('Fila alterada; ação cancelada.');
    }
    storage.setItem(
      queueKey(owner),
      JSON.stringify(rows.filter((item) => !(item.category === category && item.recordId === recordId))),
    );
    return { status: 'pending_discarded', localRetained: true, remoteChanged: false };
  }

  if (
    !preview.remoteExists
    || preview.remoteDeleted
    || !Number.isSafeInteger(preview.remoteRevision)
    || preview.remoteRevision < 1
  ) {
    throw new Error('Registro remoto não disponível para edição.');
  }
  if (!Number.isSafeInteger(row.baseRevision) || row.baseRevision !== preview.remoteRevision) {
    return { status: 'conflict', reason: 'Revisão remota diferente da referência. Compare novamente.' };
  }

  const title = String(original.title ?? '').trim();
  let rpc;
  let args;
  if (category === 'notes') {
    const body = String(original.body ?? original.content ?? original.text ?? '');
    if (!title || title.length > 120 || !body || body.length > 10000) {
      throw new Error('Nota local não atende aos requisitos do banco.');
    }
    rpc = 'nexo_update_diary_if_revision';
    args = {
      p_id: recordId,
      p_expected_revision: preview.remoteRevision,
      p_title: title,
      p_body: body,
      p_record_data: original,
    };
  } else {
    const rating = original.rating == null ? null : Number(original.rating);
    if (!title || title.length > 500 || (
      rating !== null
      && (!Number.isInteger(rating) || rating < 1 || rating > 5)
    )) {
      throw new Error('Sessão local não atende aos requisitos do banco.');
    }
    rpc = 'nexo_update_session_if_revision';
    args = {
      p_id: recordId,
      p_expected_revision: preview.remoteRevision,
      p_title: title,
      p_note: String(original.note ?? ''),
      p_rating: rating,
      p_record_data: original,
    };
  }

  await verify(client, owner);
  if (
    !sameOperation(current(storage, owner, row), row)
    || stable(localRecord(storage, owner, row, scopedStorage)) !== originalJson
  ) {
    throw new Error('Dados locais alterados; envio cancelado.');
  }

  const { data, error } = await client.rpc(rpc, args);
  if (error) {
    if (error.code === '40001' || /version conflict|record missing/i.test(error.message ?? '')) {
      return { status: 'conflict', reason: 'Outro dispositivo modificou o registro.' };
    }
    throw new Error(`Falha no envio; pendência preservada: ${error.message}`);
  }
  await verify(client, owner);
  if (data?.id !== recordId || !Number.isSafeInteger(data?.revision) || data.revision <= preview.remoteRevision) {
    throw new Error('Resposta do servidor não confirma revisão; verifique o banco antes de repetir.');
  }

  if (
    !sameOperation(current(storage, owner, row), row)
    || stable(localRecord(storage, owner, row, scopedStorage)) !== originalJson
  ) {
    return { status: 'changed_after_send', remoteRevision: data.revision };
  }
  transitionOperation(storage, owner, category, recordId, 'confirmed', { remoteConfirmed: true });
  return { status: 'applied', remoteRevision: data.revision };
}
