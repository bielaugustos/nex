/** Personal interest is separate from an application and never changes job.status. */
export function interestKey(job) {
  if (!job || (typeof job.id !== 'string' && typeof job.id !== 'number')) return '';
  return String(job.id);
}

export function normalizeInterests(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return {};

  return Object.fromEntries(
    Object.entries(input).slice(0, 1000).flatMap(([key, value]) => {
      if (
        !key
        || key.length > 150
        || !value
        || typeof value !== 'object'
        || Array.isArray(value)
      ) return [];
      const saved = value.saved === true;
      const updatedAt = Number.isFinite(value.updatedAt) && value.updatedAt >= 0
        ? value.updatedAt
        : 0;
      return saved ? [[key, { saved: true, updatedAt }]] : [];
    }),
  );
}

export function setJobInterest(input, job, patch, at = Date.now()) {
  const key = interestKey(job);
  if (!key || job.source !== 'community') {
    throw new Error('Interesses só podem ser registrados em vagas da comunidade.');
  }
  if (!patch || typeof patch !== 'object' || Array.isArray(patch)) {
    throw new Error('Dados de interesse inválidos.');
  }

  const all = normalizeInterests(input);
  const next = {
    saved: patch.saved === true,
    updatedAt: at,
  };
  if (!next.saved) {
    delete all[key];
    return all;
  }
  return { ...all, [key]: next };
}

export function interestSummary(jobs, input) {
  const all = normalizeInterests(input);
  const community = (Array.isArray(jobs) ? jobs : [])
    .filter((job) => job?.source === 'community');
  return {
    saved: community.filter((job) => all[interestKey(job)]?.saved).length,
  };
}
