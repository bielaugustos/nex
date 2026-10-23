import { betaEvidenceChecks34_64 } from './betaEvidenceGate34_64.mjs';

const PRIORITY = Object.freeze({
  rls_two_accounts: 'critical',
  other_user_cannot_edit: 'critical',
  withdrawal_recovery: 'high',
  moderation_queue: 'high',
  push_permissions: 'high',
  backup_restore: 'high',
  https_pwa: 'high',
  visitor_feed: 'medium',
  owner_publish_edit_archive: 'medium',
  candidate_private_tracking: 'medium',
});

export function prioritizeBetaBlockers34_66(evidence = {}) {
  const checks = betaEvidenceChecks34_64.map((id) => {
    const item = evidence?.[id];
    const evidenced = item?.result === 'passed'
      && typeof item?.proof === 'string'
      && item.proof.trim().length >= 8;
    return {
      id,
      priority: PRIORITY[id] || 'medium',
      evidenced,
    };
  });

  const blockers = checks
    .filter((check) => !check.evidenced)
    .sort((left, right) => (
      ['critical', 'high', 'medium', 'low'].indexOf(left.priority)
      - ['critical', 'high', 'medium', 'low'].indexOf(right.priority)
      || left.id.localeCompare(right.id)
    ))
    .map(({ id, priority }) => ({ id, priority }));

  return {
    status: 'BLOCKED_PENDING_HUMAN_APPROVAL',
    completed: checks.length - blockers.length,
    total: checks.length,
    blockers,
    automaticRelease: false,
  };
}
