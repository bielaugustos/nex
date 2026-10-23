import { withdrawWithJournal34_35 } from './withdrawalIntegration34_35.mjs';
import { withdrawOwnedPost34_27 } from './communityManagement34_27.mjs';

export async function withdrawJobBeforeDelete34_51({
  supabase,
  storage,
  job,
  withdrawRemote = withdrawOwnedPost34_27,
}) {
  if (!supabase?.auth?.getUser || !storage?.getItem || !storage?.setItem) {
    throw new Error('Sessão ou armazenamento indisponível.');
  }
  if (!job?.id || !job?.publicPostId) {
    throw new Error('Vaga sem vínculo confirmado para retirada.');
  }

  const verify = async (expected) => {
    const { data, error } = await supabase.auth.getUser();
    const uid = data?.user?.id;
    if (error || !uid || (expected && uid.toLowerCase() !== expected.toLowerCase())) {
      throw new Error('Sessão alterada.');
    }
    return uid;
  };

  const ownerId = await verify();
  const result = await withdrawWithJournal34_35({
    storage,
    ownerId,
    localId: job.id,
    postId: job.publicPostId,
    withdrawRemote: async (postId) => {
      await verify(ownerId);
      const remote = await withdrawRemote(supabase, { postId, confirmed: true });
      await verify(ownerId);
      return remote;
    },
  });
  await verify(ownerId);
  if (!result?.remoteConfirmed) throw new Error('Retirada sem confirmação do servidor.');
  return result;
}
