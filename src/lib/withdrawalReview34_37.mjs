import {
  listWithdrawals34_33,
  inspectPendingWithdrawal34_33,
} from './withdrawalRecovery34_33.mjs';

export async function reviewOwnWithdrawals34_37({ storage, supabase, ownerId }) {
  if (!supabase?.auth?.getUser) throw new Error('Supabase indisponível.');
  const verify = async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || data?.user?.id?.toLowerCase() !== String(ownerId).toLowerCase()) {
      throw new Error('Sessão alterada.');
    }
  };

  await verify();
  const pending = listWithdrawals34_33(storage, ownerId);
  const rows = [];
  for (const row of pending) {
    await verify();
    if (row.phase === 'remote_confirmed') {
      rows.push({
        localId: row.localId,
        postId: row.postId,
        phase: row.phase,
        action: 'manual_local_check',
      });
    } else if (row.phase === 'manual_review') {
      rows.push({
        localId: row.localId,
        postId: row.postId,
        phase: row.phase,
        action: 'manual_review',
      });
    } else {
      try {
        const remote = await inspectPendingWithdrawal34_33(supabase, row);
        rows.push({
          localId: row.localId,
          postId: row.postId,
          phase: row.phase,
          action: remote.status === 'archived_confirmed'
            ? 'verify_remote_then_local'
            : 'manual_review',
        });
      } catch (error) {
        if (String(error?.message || '').includes('Conta alterada')) throw error;
        rows.push({
          localId: row.localId,
          postId: row.postId,
          phase: row.phase,
          action: 'manual_review',
        });
      }
    }
  }
  await verify();
  return rows;
}

export function summarizeWithdrawals34_37(rows) {
  const summary = { total: rows.length, archived: 0, manual: 0 };
  for (const row of rows) {
    if (row.action === 'manual_local_check' || row.action === 'verify_remote_then_local') {
      summary.archived += 1;
    } else {
      summary.manual += 1;
    }
  }
  return summary;
}
