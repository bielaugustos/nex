import { shareWithIdentity34_21 } from './shareWithIdentity34_21.mjs';
import { unshareLocal34_11 } from './communityShare34_11.mjs';
import { withdrawOwnedPost34_27 } from './communityManagement34_27.mjs';

export async function publishJob34_47(client, job) {
  if (!job?.id) throw new Error('Vaga inválida para publicação.');
  const result = await shareWithIdentity34_21(client, job);
  if (!result?.id || !['published', 'draft'].includes(result.visibility)) {
    throw new Error('O Supabase não confirmou a publicação.');
  }
  return {
    id: result.id,
    visibility: result.visibility,
    moderationStatus: result.moderationStatus,
    published: result.visibility === 'published',
  };
}

export async function retractJob34_47(client, job) {
  if (!job?.publicPostId) throw new Error('Publicação sem vínculo comprovado.');
  await unshareLocal34_11(client, job);
  return { postId: job.publicPostId, archived: true };
}

export async function archiveJobPublication34_47(client, job) {
  if (!job?.publicPostId) return { archived: false, privateOnly: true };
  const response = await withdrawOwnedPost34_27(client, {
    postId: job.publicPostId,
    confirmed: true,
  });
  if (response?.post?.visibility !== 'archived') {
    throw new Error('Arquivamento não confirmado pelo Supabase.');
  }
  return { archived: true, privateOnly: false };
}
