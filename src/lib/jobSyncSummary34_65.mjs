const ISSUE_SEVERITY = Object.freeze({
  duplicate_public_link: 'high',
  visibility_mismatch: 'high',
  ownership_mismatch: 'critical',
  local_missing: 'medium',
  remote_missing: 'medium',
});

const SEVERITY_ORDER = Object.freeze({
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
});

function issueSeverity(issue) {
  return ISSUE_SEVERITY[issue?.type] || 'medium';
}

export function summarizeJobSyncReview34_65(result) {
  if (!result || result.status !== 'reviewed' || !Array.isArray(result.issues)) {
    return {
      status: 'blocked',
      total: 0,
      groups: [],
      requiresManualReview: true,
      releaseApproved: false,
      text: 'Diagnóstico indisponível: dados locais ou remotos não puderam ser verificados.',
    };
  }

  const groups = Object.values(result.issues.reduce((accumulator, issue) => {
    const severity = issueSeverity(issue);
    const key = `${severity}:${issue?.type || 'unknown'}`;
    if (!accumulator[key]) {
      accumulator[key] = {
        severity,
        type: issue?.type || 'unknown',
        count: 0,
      };
    }
    accumulator[key].count += 1;
    return accumulator;
  }, {})).sort((left, right) => (
    SEVERITY_ORDER[left.severity] - SEVERITY_ORDER[right.severity]
      || left.type.localeCompare(right.type)
  ));

  const partial = result.mayBePartial
    ? ' A consulta atingiu o limite e pode estar incompleta.'
    : '';
  const text = result.issues.length === 0
    ? `Nenhuma divergência detectada entre os registros acessíveis.${partial} Nenhum dado foi alterado.`
    : `${result.issues.length} possível(is) divergência(s) encontrada(s), agrupada(s) por prioridade.${partial} Nada foi alterado.`;

  return {
    status: 'reviewed',
    total: result.issues.length,
    groups,
    requiresManualReview: Boolean(result.mayBePartial || result.issues.length),
    releaseApproved: false,
    text,
  };
}
