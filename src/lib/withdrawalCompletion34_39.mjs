import {
  listWithdrawals34_33,
  completeLocalWithdrawal34_33,
  inspectPendingWithdrawal34_33,
} from './withdrawalRecovery34_33.mjs';

export async function completeVerifiedWithdrawal34_39({
  storage,
  supabase,
  ownerId,
  localId,
  readLocalJobs,
}) {
  if (typeof readLocalJobs !== 'function') throw new Error('Leitura atual de vagas locais obrigatória.');
  if (!supabase?.auth?.getUser) throw new Error('Supabase indisponível.');

  const verify = async () => {
    const { data, error } = await supabase.auth.getUser();
    if (
      error
      || !data?.user?.id
      || data.user.id.toLowerCase() !== String(ownerId).toLowerCase()
    ) {
      throw new Error('Sessão alterada.');
    }
  };

  await verify();
  const entries = listWithdrawals34_33(storage, ownerId);
  const entry = entries.find((item) => item.localId === String(localId).toLowerCase());
  if (!entry || entry.phase !== 'remote_confirmed') {
    throw new Error('Confirmação remota ainda não registrada no diário.');
  }

  const remote = await inspectPendingWithdrawal34_33(supabase, entry);
  if (remote.status !== 'archived_confirmed') {
    throw new Error('Arquivamento remoto não confirmado nesta consulta.');
  }
  await verify();

  const jobs = await readLocalJobs();
  if (!Array.isArray(jobs)) throw new Error('Lista local indisponível.');
  if (jobs.some((job) => String(job?.id || '').toLowerCase() === entry.localId)) {
    return { completed: false, reason: 'local_still_present', localId: entry.localId };
  }

  await verify();
  const latest = listWithdrawals34_33(storage, ownerId)
    .find((item) => item.localId === entry.localId);
  if (!latest || latest.phase !== 'remote_confirmed' || latest.postId !== entry.postId) {
    throw new Error('Diário modificado durante a conferência.');
  }
  completeLocalWithdrawal34_33(storage, {
    ownerId,
    localId: entry.localId,
    localAbsent: true,
  });
  return { completed: true, localId: entry.localId };
}
