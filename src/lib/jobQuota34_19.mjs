export function classifyPublicationError34_19(error) {
  const code = String(error?.code || '');
  const message = String(error?.message || '');
  if (code === '23514' && /Daily submission limit reached/i.test(message)) {
    return {
      kind: 'daily_limit',
      message: 'Você atingiu o limite de 5 novos anúncios em 24 horas. Edite uma publicação existente ou tente novamente após a liberação da cota.',
    };
  }
  if (code === '23514' && /Rejected post must be edited and reviewed/i.test(message)) {
    return {
      kind: 'rejected',
      message: 'Esta vaga foi rejeitada. Revise o conteúdo antes de solicitar nova publicação.',
    };
  }
  if (code === '42501') {
    return {
      kind: 'permission',
      message: 'Sem permissão para publicar esta vaga. Confira sua conta e a autorização de acesso.',
    };
  }
  if (code === '23505') {
    return {
      kind: 'duplicate',
      message: 'Já existe uma publicação com estes dados. Atualize a publicação existente.',
    };
  }
  return {
    kind: 'unknown',
    message: 'Não foi possível publicar. Verifique sua conexão e consulte o código de erro no Console.',
  };
}

export function normalizeQuota34_19(row) {
  if (!row || typeof row !== 'object') return null;
  const used = Number(row.used_24h);
  const limit = Number(row.daily_limit);
  const next = row.next_available_at;
  if (!Number.isInteger(used) || used < 0 || !Number.isInteger(limit) || limit < 1) return null;
  const nextAt = next && Number.isFinite(Date.parse(next))
    ? new Date(next).toISOString()
    : null;
  return {
    used,
    limit,
    remaining: Math.max(0, limit - used),
    nextAt,
  };
}

export async function fetchPublicationQuota34_19(supabase) {
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData?.user) {
    throw new Error('Entre na sua conta para consultar o limite de publicações.');
  }
  const { data, error } = await supabase.rpc('nexo_job_quota_34_19');
  if (error) {
    throw new Error('O indicador de cota ainda não está disponível. Verifique a migração 013.');
  }
  const quota = normalizeQuota34_19(data);
  if (!quota) throw new Error('Resposta inválida ao consultar a cota.');
  return quota;
}

const inFlight = new WeakMap();

export function submitOnce34_19(client, localId, operation) {
  if (!client || (typeof client !== 'object' && typeof client !== 'function')) {
    return Promise.reject(new Error('Cliente inválido'));
  }
  if (typeof operation !== 'function') return Promise.reject(new Error('Operação inválida'));
  let bucket = inFlight.get(client);
  if (!bucket) {
    bucket = new Map();
    inFlight.set(client, bucket);
  }
  const id = String(localId || '');
  if (!id) return Promise.reject(new Error('Registro local sem identificador.'));
  if (bucket.has(id)) return bucket.get(id);
  const task = Promise.resolve()
    .then(operation)
    .finally(() => {
      if (bucket.get(id) === task) bucket.delete(id);
    });
  bucket.set(id, task);
  return task;
}
