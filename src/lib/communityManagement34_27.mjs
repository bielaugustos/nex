import { planLegacyLinks34_23 } from './reconcileLegacy34_23.mjs';
import { reconcileTrackedJob34_26 } from './withdrawalSafety34_26.mjs';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function verifiedOwner(client) {
  if (!client?.auth?.getUser || !client?.from) throw new Error('Supabase indisponível.');
  const { data, error } = await client.auth.getUser();
  const ownerId = data?.user?.id;
  if (error || !UUID.test(ownerId || '')) throw new Error('Entre na sua conta para gerenciar anúncios.');
  return ownerId;
}

async function ownPosts(client, ownerId) {
  const result = await client
    .from('nexo_public_job_posts')
    .select('*')
    .eq('owner_id', ownerId)
    .limit(200);
  if (result.error) throw new Error('Não foi possível consultar suas publicações.');
  return Array.isArray(result.data) ? result.data : [];
}

export async function previewOwnReconciliation34_27(client, localJobs) {
  const ownerId = await verifiedOwner(client);
  const posts = await ownPosts(client, ownerId);
  const plan = planLegacyLinks34_23(localJobs, posts, ownerId);
  return { ...plan, ownerId };
}

export async function confirmLocalReconciliation34_27(
  client,
  localJobs,
  { localId, publicPostId },
  persist,
) {
  if (typeof persist !== 'function') throw new Error('Persistência local obrigatória.');
  const ownerId = await verifiedOwner(client);
  const posts = await ownPosts(client, ownerId);
  const plan = planLegacyLinks34_23(localJobs, posts, ownerId);
  const match = plan.links.find((link) => (
    link.localId === String(localId || '').toLowerCase()
    && link.publicPostId === String(publicPostId || '').toLowerCase()
    && link.alreadyInDatabase
  ));
  if (!match) throw new Error('Vínculo não comprovado para esta conta.');
  const updated = (Array.isArray(localJobs) ? localJobs : []).map((job) => (
    job.id?.toLowerCase() === match.localId
      ? { ...job, publicPostId: match.publicPostId }
      : job
  ));
  await persist(updated, ownerId);
  return { jobs: updated, ownerId };
}

export async function withdrawOwnedPost34_27(client, { postId, confirmed }) {
  const ownerId = await verifiedOwner(client);
  if (confirmed !== true || !UUID.test(postId || '')) {
    throw new Error('Retirada exige confirmação.');
  }
  const current = await client
    .from('nexo_public_job_posts')
    .select('*')
    .eq('id', postId)
    .eq('owner_id', ownerId)
    .maybeSingle();
  if (current.error || !current.data) throw new Error('Publicação não encontrada para esta conta.');

  const result = await client
    .from('nexo_public_job_posts')
    .update({ visibility: 'archived', published_at: null })
    .eq('id', postId)
    .eq('owner_id', ownerId)
    .select('*')
    .maybeSingle();
  if (result.error || !result.data || result.data.owner_id !== ownerId) {
    throw new Error('Não foi possível retirar a publicação.');
  }
  return { ownerId, post: result.data };
}

export function preservePrivateApplication34_27(tracked, remote) {
  return reconcileTrackedJob34_26(tracked, remote);
}
