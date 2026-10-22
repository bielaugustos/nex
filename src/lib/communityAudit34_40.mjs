import { listWithdrawals34_33 } from './withdrawalRecovery34_33.mjs';

export function auditWithdrawalJournal34_40(storage, ownerId) {
  const rows = listWithdrawals34_33(storage, ownerId);
  return {
    total: rows.length,
    prepared: rows.filter((row) => row.phase === 'prepared').length,
    remoteConfirmed: rows.filter((row) => row.phase === 'remote_confirmed').length,
    manualReview: rows.filter((row) => row.phase === 'manual_review').length,
    readyForPublicRelease: false,
    nextStep: rows.length
      ? 'Revisar cada retirada com sessão verificada e confirmar ausência local.'
      : 'Validar RLS, Push, moderação e recuperação no ambiente real.',
  };
}
