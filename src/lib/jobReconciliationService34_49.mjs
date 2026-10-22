import {
  previewOwnReconciliation34_27,
  confirmLocalReconciliation34_27,
} from './communityManagement34_27.mjs';

export async function reconcileOwnedJob34_49(client, localJobs, job, { confirm, persist } = {}) {
  if (!job?.id) throw new Error('Vaga inválida.');
  if (job.publicPostId) return { status: 'already_linked' };
  if (typeof confirm !== 'function' || typeof persist !== 'function') {
    throw new Error('Confirmação e persistência obrigatórias.');
  }

  const plan = await previewOwnReconciliation34_27(client, localJobs);
  const key = String(job.id).toLowerCase();
  const matches = plan.links.filter((link) => link.localId === key && link.alreadyInDatabase);
  const isAmbiguous = plan.ambiguous.some(
    (entry) => String(entry.local?.id || '').toLowerCase() === key,
  );
  if (isAmbiguous || matches.length !== 1) return { status: 'unverified' };
  if (await confirm(matches[0]) !== true) return { status: 'cancelled' };

  const expectedOwner = plan.ownerId;
  const verifiedPersist = async (updated, ownerId) => {
    const check = await client.auth.getUser();
    if (
      check.error
      || !ownerId
      || ownerId !== expectedOwner
      || check.data?.user?.id !== ownerId
    ) {
      throw new Error('A conta mudou durante a reconciliação.');
    }
    return persist(updated, ownerId);
  };
  const result = await confirmLocalReconciliation34_27(
    client,
    localJobs,
    { localId: job.id, publicPostId: matches[0].publicPostId },
    verifiedPersist,
  );
  return {
    status: 'linked',
    publicPostId: matches[0].publicPostId,
    ownerId: result.ownerId,
  };
}
