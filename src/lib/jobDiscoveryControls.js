/** Explicit local choices, independent from interests and application status. */
export function normalizeHiddenJobs(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return {};
  return Object.fromEntries(
    Object.entries(input)
      .slice(0, 1000)
      .flatMap(([id, value]) => (
        id && id.length <= 150 && value === true ? [[id, true]] : []
      )),
  );
}

export function setJobHidden(input, job, hidden) {
  if (
    job?.source !== 'community'
    || (typeof job.id !== 'string' && typeof job.id !== 'number')
  ) {
    throw new Error('Apenas oportunidades da comunidade podem ser ocultadas.');
  }
  const result = normalizeHiddenJobs(input);
  const id = String(job.id);
  if (hidden) result[id] = true;
  else delete result[id];
  return result;
}

export function isJobHidden(job, input) {
  return job?.source === 'community'
    && normalizeHiddenJobs(input)[String(job.id)] === true;
}

/** Interleave categories while preserving score order inside each category. */
export function diversifyRecommendations(entries) {
  const groups = new Map();
  for (const entry of Array.isArray(entries) ? entries : []) {
    const category = String(entry.job?.category || 'Outros')
      .trim()
      .toLocaleLowerCase('pt-BR');
    if (!groups.has(category)) groups.set(category, []);
    groups.get(category).push(entry);
  }
  const output = [];
  while ([...groups.values()].some((group) => group.length)) {
    for (const group of groups.values()) {
      if (group.length) output.push(group.shift());
    }
  }
  return output;
}
