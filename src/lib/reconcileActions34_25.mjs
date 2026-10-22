import { planLegacyLinks34_23 } from './reconcileLegacy34_23.mjs';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const valid = (value) => typeof value === 'string' && UUID.test(value);

export function previewReconcile34_25(localJobs, posts, ownerId) {
  const plan = planLegacyLinks34_23(localJobs, posts, ownerId);
  return {
    ...plan,
    suggestions: plan.links.map((link) => ({
      ...link,
      action: link.needsBackfill ? 'requires_remote_review' : 'local_link_only',
    })),
  };
}

export function attachVerifiedLocalLink34_25(
  localJobs,
  posts,
  ownerId,
  { localId, publicPostId },
) {
  if (!valid(localId) || !valid(publicPostId)) throw new Error('Identificadores inválidos.');
  const plan = planLegacyLinks34_23(localJobs, posts, ownerId);
  const localKey = localId.toLowerCase();
  const postKey = publicPostId.toLowerCase();
  const match = plan.links.find((link) => (
    link.localId === localKey && link.publicPostId === postKey
  ));
  if (!match || plan.ambiguous.some((item) => item.local?.id?.toLowerCase() === localKey)) {
    throw new Error('Vínculo não comprovado ou ambíguo.');
  }
  if (!match.alreadyInDatabase) {
    throw new Error('O banco ainda não confirma local_record_id; requer reconciliação administrativa.');
  }
  return (Array.isArray(localJobs) ? localJobs : []).map((job) => (
    job.id?.toLowerCase() === localKey
      ? { ...job, publicPostId: match.publicPostId }
      : job
  ));
}
