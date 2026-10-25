import {
  TRACK_STAGES_34_99,
  trackingEntries34_99,
  trackingId34_99,
} from './communityTracking34_99.mjs';

export function trackingCards35_00(store, visibleJobs = [], stage = 'Todas') {
  const byId = new Map();
  for (const job of visibleJobs) {
    const id = trackingId34_99(job);
    if (id && !byId.has(id)) byId.set(id, job);
  }

  return trackingEntries34_99(store)
    .filter((entry) => stage === 'Todas' || entry.stage === stage)
    .map((entry) => {
      const live = byId.get(entry.id);
      const snapshot = entry.snapshot || {};
      return {
        ...(live || {}),
        id: `tracking:${entry.id}`,
        publicPostId: entry.id.startsWith('local:') ? undefined : entry.id,
        source: 'tracking',
        title: live?.title || snapshot.title || 'Vaga acompanhada',
        company: live?.company || snapshot.company || '',
        location: live?.location || snapshot.location || '',
        status: entry.stage,
        trackingUnavailable35_00: !live,
        trackingOriginal35_00: live || null,
      };
    });
}

export function trackingCount35_00(store, stage) {
  return trackingEntries34_99(store).filter((entry) => entry.stage === stage).length;
}

export function trackingStages35_00() {
  return TRACK_STAGES_34_99;
}
