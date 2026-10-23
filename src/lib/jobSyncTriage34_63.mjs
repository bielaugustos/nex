const descriptions = Object.freeze({
  duplicate_or_missing_local_id: 'Identificadores locais duplicados ou ausentes',
  duplicate_public_link: 'Mais de uma vaga local vinculada à mesma publicação',
  duplicate_remote_id: 'Publicação repetida no conjunto consultado',
  remote_not_visible_or_missing: 'Publicação não encontrada na consulta (pode ser RLS ou paginação)',
  local_record_mismatch: 'Identificador local divergente do banco',
  archive_state_mismatch: 'Arquivamento local e remoto divergentes',
  visibility_mismatch: 'Visibilidade local e remota divergentes',
});

const severity = Object.freeze({
  duplicate_or_missing_local_id: 'high',
  duplicate_public_link: 'high',
  duplicate_remote_id: 'high',
  local_record_mismatch: 'high',
  archive_state_mismatch: 'medium',
  visibility_mismatch: 'medium',
  remote_not_visible_or_missing: 'unknown',
});

export function triageJobSync34_63(review) {
  if (review?.status !== 'reviewed' || !Array.isArray(review.issues)) {
    return {
      status: 'blocked',
      confidence: 'none',
      groups: [],
      total: 0,
      message: 'Diagnóstico incompleto ou indisponível.',
    };
  }
  const groups = new Map();
  for (const issue of review.issues) {
    const type = typeof issue?.type === 'string' ? issue.type : 'unknown';
    const current = groups.get(type) || {
      type,
      label: descriptions[type] || 'Inconsistência não classificada',
      severity: severity[type] || 'unknown',
      count: 0,
    };
    current.count += 1;
    groups.set(type, current);
  }
  const ranks = { high: 0, medium: 1, unknown: 2 };
  const result = [...groups.values()].sort(
    (left, right) => ranks[left.severity] - ranks[right.severity]
      || left.type.localeCompare(right.type),
  );
  const partial = Boolean(review.mayBePartial);
  return {
    status: 'reviewed',
    confidence: partial ? 'partial' : 'scoped',
    groups: result,
    total: review.issues.length,
    message: review.issues.length === 0
      ? (partial
        ? 'Nenhuma divergência detectada na amostra consultada.'
        : 'Nenhuma divergência detectada nos registros acessíveis.')
      : `${review.issues.length} ocorrência(s) em ${result.length} categoria(s); verificação manual necessária.`,
    warnings: partial
      ? ['A consulta remota atingiu o limite; resultados podem estar incompletos.']
      : [],
    releaseApproved: false,
  };
}

export function formatJobSyncTriage34_63(triage) {
  if (triage?.status !== 'reviewed') {
    return 'Diagnóstico indisponível; nenhuma ação executada.';
  }
  const groups = triage.groups
    .map((group) => `${group.count}× ${group.label}`)
    .join('; ');
  return `${triage.message}${groups ? ` ${groups}.` : ''}${
    triage.confidence === 'partial' ? ' Consulta parcial.' : ''
  } Nenhum dado foi modificado.`;
}
