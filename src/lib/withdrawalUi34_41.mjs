import { completeVerifiedWithdrawal34_39 } from './withdrawalCompletion34_39.mjs';
import { listWithdrawals34_33 } from './withdrawalRecovery34_33.mjs';

export function readPersistedJobs34_41(storage, ownerId) {
  if (!storage?.getItem || !/^[0-9a-f]{8}-[0-9a-f-]{27,}$/i.test(ownerId || '')) {
    throw new Error('Conta/storage inválidos.');
  }
  const raw = storage.getItem(`nexo:account:${ownerId.toLowerCase()}:nexo_jobs`);
  if (raw === null) throw new Error('Registro persistido indisponível; conclusão bloqueada.');
  let rows;
  try {
    rows = JSON.parse(raw);
  } catch {
    throw new Error('Dados locais ilegíveis; conclusão bloqueada.');
  }
  if (!Array.isArray(rows)) throw new Error('Dados locais inválidos; conclusão bloqueada.');
  return rows;
}

export async function finalizeOwnWithdrawals34_41({ storage, supabase, ownerId }) {
  if (!supabase?.auth?.getUser || !storage?.getItem) {
    throw new Error('Sessão ou armazenamento indisponível.');
  }
  const { data, error } = await supabase.auth.getUser();
  if (error || data?.user?.id?.toLowerCase() !== String(ownerId).toLowerCase()) {
    throw new Error('Sessão alterada.');
  }

  const entries = listWithdrawals34_33(storage, ownerId);
  const rows = [];
  for (const entry of entries) {
    if (entry.phase !== 'remote_confirmed') {
      rows.push({ localId: entry.localId, state: 'requires_review' });
      continue;
    }
    try {
      const outcome = await completeVerifiedWithdrawal34_39({
        storage,
        supabase,
        ownerId,
        localId: entry.localId,
        readLocalJobs: () => readPersistedJobs34_41(storage, ownerId),
      });
      rows.push({
        localId: entry.localId,
        state: outcome.completed ? 'completed' : 'local_still_present',
      });
    } catch {
      rows.push({ localId: entry.localId, state: 'requires_review' });
    }
  }
  return {
    total: rows.length,
    completed: rows.filter((row) => row.state === 'completed').length,
    pending: rows.filter((row) => row.state !== 'completed').length,
    rows,
  };
}
