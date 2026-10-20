import { interestKey, normalizeInterests } from './jobInterest.js';
import { normalizePreferenceText } from './jobPreferences.js';

/** Explicit, local-only hints from at least two distinct saved community jobs. */
export function interestSignalsForJob(job, jobs, interests, enabled = false) {
  if (!enabled || job?.source !== 'community') return [];

  const saved = normalizeInterests(interests);
  const references = (Array.isArray(jobs) ? jobs : []).filter((item) => (
    item?.source === 'community'
    && item.id !== job.id
    && saved[interestKey(item)]?.saved
  ));
  if (references.length < 2) return [];

  const fields = [
    ['category', 'Área semelhante a oportunidades salvas'],
    ['modality', 'Modalidade semelhante a oportunidades salvas'],
  ];
  return fields.flatMap(([field, label]) => {
    const value = normalizePreferenceText(job[field]);
    if (!value || value === 'nao informado' || value === 'outros') return [];
    const matches = references.filter(
      (item) => normalizePreferenceText(item[field]) === value,
    ).length;
    return matches >= 2
      ? [{ type: `interest-${field}`, label, points: 1 }]
      : [];
  });
}
