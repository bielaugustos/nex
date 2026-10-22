const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function planLocalDelete34_31(job) {
  if (!job || typeof job !== 'object' || !job.id) return { allowed: false, reason: 'invalid_job' };
  if (job.publicPostId) {
    if (!UUID.test(String(job.publicPostId))) return { allowed: false, reason: 'invalid_public_id' };
    return { allowed: true, remoteWithdrawalRequired: true, postId: job.publicPostId };
  }
  if (
    job.communityVisible === true
    || job.communityPublishState === 'published'
    || job.communityPublishState === 'pending'
  ) {
    return { allowed: false, reason: 'unverified_legacy_publication' };
  }
  return { allowed: true, remoteWithdrawalRequired: false, postId: null };
}

export async function deleteOwnedJob34_31({ job, confirm, withdraw, removeLocal }) {
  const plan = planLocalDelete34_31(job);
  if (!plan.allowed) return { ok: false, reason: plan.reason };
  if (typeof confirm !== 'function' || await confirm(job) !== true) {
    return { ok: false, reason: 'cancelled' };
  }
  if (typeof removeLocal !== 'function') throw new TypeError('removeLocal required');
  if (plan.remoteWithdrawalRequired) {
    if (typeof withdraw !== 'function') throw new TypeError('withdraw required');
    const result = await withdraw(plan.postId);
    if (!result || result.removedFromPublicFeed !== true) {
      throw new Error('Retirada não confirmada no Supabase. Vaga local preservada.');
    }
  }
  await removeLocal(job);
  return { ok: true, remoteWithdrawn: plan.remoteWithdrawalRequired };
}
