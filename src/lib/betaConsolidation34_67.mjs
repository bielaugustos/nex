import { summarizeJobSyncReview34_65 } from './jobSyncSummary34_65.mjs';
import { prioritizeBetaBlockers34_66 } from './betaBlockers34_66.mjs';

export function consolidateBetaStatus34_67({ syncReview = null, evidence = {} } = {}) {
  const sync = summarizeJobSyncReview34_65(syncReview);
  const beta = prioritizeBetaBlockers34_66(evidence);
  const syncBlocked = sync.requiresManualReview;

  return {
    status: 'BLOCKED_PENDING_HUMAN_APPROVAL',
    automaticRelease: false,
    synchronization: {
      status: sync.status,
      total: sync.total,
      partial: sync.status !== 'reviewed' || sync.requiresManualReview,
      groups: sync.groups,
      text: sync.text,
    },
    evidence: {
      completed: beta.completed,
      total: beta.total,
    },
    pending: [
      ...(syncBlocked
        ? [{
          id: 'sync_review',
          priority: 'critical',
          action: 'Revisar integridade da sincronização e abrangência da consulta.',
        }]
        : []),
      ...beta.blockers,
    ],
  };
}
