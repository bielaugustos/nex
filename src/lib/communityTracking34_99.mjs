export const TRACK_STAGES_34_99 = Object.freeze([
  'Interesse',
  'Candidatura preparada',
  'Candidatura enviada',
  'Entrevista',
  'Encerrada',
]);

export function trackingId34_99(job) {
  return String(
    job?.publicPostId
      || (String(job?.id || '').startsWith('public:') ? String(job.id).slice(7)
        : String(job?.id || '').startsWith('tracking:') ? String(job.id).slice(9)
          : (job?.source === 'manual' && job?.id ? `local:${job.id}` : '')),
  ).trim();
}

export function normalizeTracking34_99(input) {
  return input && typeof input === 'object' && !Array.isArray(input) ? input : {};
}

export function beginTracking34_99(input, job, now = Date.now()) {
  const id = trackingId34_99(job);
  if (!id) return normalizeTracking34_99(input);

  const all = normalizeTracking34_99(input);
  if (all[id]) return all;

  return {
    ...all,
    [id]: {
      id,
      stage: 'Interesse',
      startedAt: now,
      updatedAt: now,
      notes: [],
      history: [{
        id: `${id}:interest:${now}`,
        kind: 'started',
        stage: 'Interesse',
        at: now,
      }],
      snapshot: {
        title: String(job.title || 'Vaga'),
        company: String(job.company || ''),
        location: String(job.location || ''),
      },
    },
  };
}

export function advanceTracking34_99(input, id, details = '', now = Date.now()) {
  const all = normalizeTracking34_99(input);
  const old = all[id];
  if (!old) return all;

  const index = TRACK_STAGES_34_99.indexOf(old.stage);
  if (index < 0 || index === TRACK_STAGES_34_99.length - 1) return all;

  const previous = old.stage;
  const stage = TRACK_STAGES_34_99[index + 1];
  const note = String(details || '').trim().slice(0, 500);
  const history = Array.isArray(old.history) ? old.history : [];
  return {
    ...all,
    [id]: {
      ...old,
      stage,
      updatedAt: now,
      notes: note
        ? [...(Array.isArray(old.notes) ? old.notes : []), { stage, text: note, at: now }]
        : (Array.isArray(old.notes) ? old.notes : []),
      history: [
        ...history,
        {
          id: `${id}:${stage}:${now}`,
          kind: 'advanced',
          previous,
          stage,
          details: note,
          at: now,
        },
      ],
    },
  };
}

export function markPreparationTracking34_99(input, job, now = Date.now()) {
  const id = trackingId34_99(job);
  if (!id) return normalizeTracking34_99(input);

  const tracking = normalizeTracking34_99(input);
  const current = tracking[id] ? tracking : beginTracking34_99(tracking, job, now);
  return current[id]?.stage === 'Interesse'
    ? advanceTracking34_99(current, id, '', now)
    : current;
}

export function removeTracking34_99(input, id) {
  const all = normalizeTracking34_99(input);
  if (!all[id]) return all;

  const remaining = { ...all };
  delete remaining[id];
  return remaining;
}

export function trackingEntries34_99(input) {
  return Object.values(normalizeTracking34_99(input))
    .filter((entry) => entry && TRACK_STAGES_34_99.includes(entry.stage));
}

export function removeMissingTracking34_99(input, publicPostIds) {
  const activeIds = publicPostIds instanceof Set
    ? new Set([...publicPostIds].map((id) => String(id)))
    : new Set(
      (Array.isArray(publicPostIds) ? publicPostIds : []).map((id) => String(id)),
    );

  return Object.fromEntries(
    Object.entries(normalizeTracking34_99(input))
      .filter(([id, entry]) => activeIds.has(String(id)) && entry),
  );
}
