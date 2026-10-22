/** NEXO 32.3.8: manual, revision-checked remote operations. No automatic sync. */
const TABLES = { notes: 'nexo_diary_entries', sessions: 'nexo_sessions' };

function categoryTable(category) {
  if (!Object.hasOwn(TABLES, category)) throw new Error('Categoria inválida.');
  return TABLES[category];
}

function requireId(value) {
  if (typeof value !== 'string' || !value.trim() || value.length > 256) {
    throw new Error('ID inválido.');
  }
  return value;
}

function requireRevision(value) {
  if (!Number.isSafeInteger(value) || value < 1) throw new Error('Revisão inválida.');
  return value;
}

async function verify(client, userId) {
  if (!client?.auth?.getUser || typeof userId !== 'string' || !userId) {
    throw new Error('Conta não informada.');
  }
  const { data, error } = await client.auth.getUser();
  if (error || data?.user?.id !== userId) throw new Error('A sessão mudou. Operação cancelada.');
}

/** Query includes tombstones; never filters deleted_at out. */
export async function fetchRevisionRecord({ client, userId, category, id }) {
  const table = categoryTable(category);
  requireId(id);
  await verify(client, userId);
  const { data, error } = await client.from(table)
    .select('id,user_id,title,record_data,revision,deleted_at,updated_at')
    .eq('user_id', userId)
    .eq('id', id)
    .maybeSingle();
  if (error) throw new Error(`Falha ao consultar registro: ${error.message}`);
  await verify(client, userId);
  if (data && data.user_id !== userId) throw new Error('Proprietário inesperado.');
  return data ?? null;
}

export function prepareConditionalEdit({ category, base, draft }) {
  categoryTable(category);
  if (!base || base.deleted_at) throw new Error('Registro inexistente ou excluído.');
  const id = requireId(base.id);
  const revision = requireRevision(base.revision);
  if (!draft || typeof draft !== 'object' || Array.isArray(draft)) {
    throw new Error('Edição inválida.');
  }
  const title = String(draft.title ?? '').trim();
  const recordData = draft.record_data;
  if (!recordData || Array.isArray(recordData) || typeof recordData !== 'object') {
    throw new Error('record_data deve ser um objeto.');
  }
  if (category === 'notes') {
    const body = String(draft.body ?? '');
    if (!title || title.length > 120 || !body || body.length > 10000) {
      throw new Error('Título ou conteúdo da nota inválido.');
    }
    return {
      rpc: 'nexo_update_diary_if_revision',
      args: {
        p_id: id,
        p_expected_revision: revision,
        p_title: title,
        p_body: body,
        p_record_data: recordData,
      },
    };
  }
  const note = String(draft.note ?? '');
  const rating = draft.rating == null ? null : Number(draft.rating);
  if (
    !title
    || title.length > 500
    || (rating !== null && (!Number.isInteger(rating) || rating < 1 || rating > 5))
  ) {
    throw new Error('Título ou nota da sessão inválida.');
  }
  return {
    rpc: 'nexo_update_session_if_revision',
    args: {
      p_id: id,
      p_expected_revision: revision,
      p_title: title,
      p_note: note,
      p_rating: rating,
      p_record_data: recordData,
    },
  };
}

export function prepareConditionalDelete({ category, base }) {
  categoryTable(category);
  if (!base || base.deleted_at) throw new Error('Registro inexistente ou já excluído.');
  return {
    rpc: 'nexo_soft_delete_if_revision',
    args: {
      p_category: category,
      p_id: requireId(base.id),
      p_expected_revision: requireRevision(base.revision),
    },
  };
}

/** Avoid RPC if current remote revision is no longer the one user reviewed. */
export async function commitConditionalOperation({
  client,
  userId,
  category,
  base,
  operation,
  confirmation,
}) {
  if (confirmation !== (operation === 'delete' ? 'EXCLUIR' : 'SALVAR')) {
    throw new Error('Confirmação necessária.');
  }
  if (!base || base.deleted_at) throw new Error('Registro já excluído.');
  const expected = requireRevision(base.revision);
  const fresh = await fetchRevisionRecord({ client, userId, category, id: base.id });
  if (!fresh || fresh.deleted_at || fresh.revision !== expected) {
    return { status: 'conflict', current: fresh };
  }
  const prepared = operation === 'delete'
    ? prepareConditionalDelete({ category, base })
    : prepareConditionalEdit({ category, base, draft: operation });
  await verify(client, userId);
  const { data, error } = await client.rpc(prepared.rpc, prepared.args);
  if (error) {
    if (error.code === '40001' || /version conflict|record missing/i.test(error.message ?? '')) {
      return {
        status: 'conflict',
        current: await fetchRevisionRecord({ client, userId, category, id: base.id }),
      };
    }
    throw new Error(`Alteração não realizada: ${error.message}`);
  }
  await verify(client, userId);
  return { status: 'applied', data };
}
