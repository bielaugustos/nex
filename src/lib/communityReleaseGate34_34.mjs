export const REQUIRED = Object.freeze([
  'supabase_rls_two_accounts',
  'public_feed_anonymous',
  'owner_create_edit_archive',
  'candidate_private_history',
  'withdrawal_crash_recovery',
  'web_push_auth_ownership',
  'moderation_reports',
  'https_pwa',
  'backup_restore',
  'privacy_review',
]);

export function inspectEvidence34_34(data) {
  const checks = data?.checks && typeof data.checks === 'object' ? data.checks : {};
  const result = REQUIRED.map((id) => {
    const item = checks[id];
    const validEvidence = item?.status === 'passed'
      && typeof item?.evidence === 'string'
      && item.evidence.trim().length >= 12
      && typeof item?.verifiedAt === 'string'
      && !Number.isNaN(Date.parse(item.verifiedAt));
    return { id, status: validEvidence ? 'verified' : 'missing_or_incomplete' };
  });
  return {
    status: result.every((item) => item.status === 'verified')
      ? 'EVIDENCE_COMPLETE_REQUIRES_HUMAN_RELEASE_REVIEW'
      : 'BLOCKED',
    checks: result,
  };
}

export function templateEvidence34_34() {
  return {
    schema: 'nexo-rc1-evidence-34.34',
    checks: Object.fromEntries(REQUIRED.map((id) => [
      id,
      { status: 'pending', evidence: '', verifiedAt: null },
    ])),
  };
}
