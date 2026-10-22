export const REPORT_REASONS_33_12 = Object.freeze([
  ['spam', 'Spam ou anúncio repetitivo'],
  ['misleading', 'Informações enganosas'],
  ['unsafe_link', 'Link suspeito'],
  ['discrimination', 'Conteúdo discriminatório'],
  ['other', 'Outro problema'],
]);

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function publicPostId33_12(job) {
  const id = job?.publicPostId ?? job?.public_post_id;
  return typeof id === 'string' && UUID.test(id) ? id : null;
}

export function allowedReportReason33_12(reason) {
  return REPORT_REASONS_33_12.some(([value]) => value === reason);
}

export async function submitJobReport33_12(client, postId, reason) {
  if (!client?.auth?.getUser || typeof client.rpc !== 'function') {
    throw new Error('Cliente de autenticação indisponível');
  }
  if (!publicPostId33_12({ publicPostId: postId }) || !allowedReportReason33_12(reason)) {
    throw new Error('Denúncia inválida');
  }
  const { data: identity, error: authError } = await client.auth.getUser();
  if (authError || !identity?.user?.id) {
    throw new Error('Entre na sua conta para denunciar');
  }
  const { data, error } = await client.rpc('nexo_report_job_33_11', {
    p_post_id: postId,
    p_reason: reason,
  });
  if (error) {
    throw new Error('Não foi possível registrar a denúncia. Confira a conexão ou tente novamente.');
  }
  if (data !== true) {
    throw new Error('Este anúncio não está disponível para denúncia.');
  }
  return true;
}
