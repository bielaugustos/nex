import {
  inspectJobSync34_59,
  inspectPersistedJobs34_59,
} from './jobSyncIntegrity34_59.mjs';

export async function reviewOwnJobSync34_61({ supabase, storage, limit = 500 }) {
  if (!supabase?.auth?.getUser || !supabase?.from) {
    throw new Error('Supabase indisponível.');
  }
  const session = await supabase.auth.getUser();
  if (session.error || !session.data?.user?.id) throw new Error('Autenticação obrigatória.');
  const ownerId = session.data.user.id;
  const persisted = inspectPersistedJobs34_59(storage, ownerId);
  if (persisted.status !== 'ok') {
    return {
      status: 'blocked',
      reason: persisted.status,
      issues: [],
      total: 0,
    };
  }
  if (!Number.isInteger(limit) || limit < 1 || limit > 500) {
    throw new Error('Limite inválido.');
  }
  const { data, error } = await supabase
    .from('nexo_public_job_posts')
    .select('id,owner_id,local_record_id,visibility,moderation_status')
    .eq('owner_id', ownerId)
    .limit(limit);
  if (error || !Array.isArray(data)) {
    throw new Error('Não foi possível consultar as publicações; nenhum dado alterado.');
  }
  const second = await supabase.auth.getUser();
  if (second.error || second.data?.user?.id !== ownerId) {
    throw new Error('Sessão alterada durante a auditoria.');
  }
  const report = inspectJobSync34_59(persisted.jobs, data);
  return {
    status: 'reviewed',
    ownerId,
    remoteCount: data.length,
    mayBePartial: data.length === limit,
    total: report.issues.length,
    issues: report.issues,
    localCount: report.localCount,
    needsReview: report.needsReview,
    informational: true,
  };
}

export function summarizeOwnJobSync34_61(result) {
  if (result.status !== 'reviewed') {
    return 'Diagnóstico indisponível: dados locais ausentes ou inválidos.';
  }
  const partial = result.mayBePartial
    ? ' A consulta atingiu o limite e pode estar incompleta.'
    : '';
  return result.total === 0
    ? `Nenhuma divergência detectada entre os registros acessíveis.${partial}`
    : `${result.total} possível(is) divergência(s). Verifique os vínculos e as políticas RLS; nada foi alterado.${partial}`;
}
