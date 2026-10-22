import {
  prepareWithdrawal34_33,
  markRemoteWithdrawn34_33,
  listWithdrawals34_33,
  inspectPendingWithdrawal34_33,
} from './withdrawalRecovery34_33.mjs';

export async function withdrawWithJournal34_35({
  storage,
  ownerId,
  localId,
  postId,
  withdrawRemote,
}) {
  if (typeof withdrawRemote !== 'function') throw new Error('Função de retirada indisponível.');
  const existing = listWithdrawals34_33(storage, ownerId)
    .find((entry) => entry.localId.toLowerCase() === String(localId).toLowerCase());
  const entry = prepareWithdrawal34_33(storage, { ownerId, localId, postId });
  if (entry.phase === 'remote_confirmed') {
    return {
      alreadyArchived: true,
      remoteConfirmed: true,
      removedFromPublicFeed: true,
    };
  }
  if (entry.phase === 'manual_review') throw new Error('Retirada exige revisão manual.');
  if (existing) throw new Error('Operação anterior precisa ser verificada.');

  const result = await withdrawRemote(postId);
  const remotePost = result?.post ?? result;
  markRemoteWithdrawn34_33(storage, { ownerId, localId, postId, remotePost });
  return {
    remoteConfirmed: true,
    alreadyArchived: false,
    removedFromPublicFeed: true,
  };
}

export async function reviewWithdrawals34_36({ storage, ownerId, supabase }) {
  const entries = listWithdrawals34_33(storage, ownerId);
  const result = [];
  for (const entry of entries) {
    if (entry.phase === 'remote_confirmed') {
      result.push({
        localId: entry.localId,
        postId: entry.postId,
        phase: entry.phase,
        next: 'verify_local_then_complete',
      });
      continue;
    }
    if (entry.phase === 'manual_review') {
      result.push({
        localId: entry.localId,
        postId: entry.postId,
        phase: entry.phase,
        next: 'manual_review',
      });
      continue;
    }
    try {
      const detail = await inspectPendingWithdrawal34_33(supabase, entry);
      result.push({
        localId: entry.localId,
        postId: entry.postId,
        phase: entry.phase,
        next: detail.next,
        status: detail.status,
      });
    } catch {
      result.push({
        localId: entry.localId,
        postId: entry.postId,
        phase: entry.phase,
        next: 'manual_review',
        status: 'unverified',
      });
    }
  }
  return result;
}
