export const betaEvidenceChecks34_64 = Object.freeze([
  'visitor_feed',
  'owner_publish_edit_archive',
  'other_user_cannot_edit',
  'candidate_private_tracking',
  'rls_two_accounts',
  'moderation_queue',
  'withdrawal_recovery',
  'push_permissions',
  'backup_restore',
  'https_pwa',
]);

export function assessBetaEvidence34_64(evidence = {}) {
  const checks = betaEvidenceChecks34_64.map((id) => {
    const item = evidence?.[id];
    const passed = item?.result === 'passed'
      && typeof item?.proof === 'string'
      && item.proof.trim().length >= 8;
    return { id, status: passed ? 'evidenced' : 'pending' };
  });
  return {
    status: checks.every((check) => check.status === 'evidenced')
      ? 'READY_FOR_HUMAN_REVIEW'
      : 'BLOCKED',
    automaticRelease: false,
    completed: checks.filter((check) => check.status === 'evidenced').length,
    total: checks.length,
    checks,
  };
}
