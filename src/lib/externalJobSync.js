import { validateFeedUrl } from './externalJobs.js';

export const EXTERNAL_CHECK = Object.freeze({
  PRESENT: 'present',
  MISSING: 'missing',
  UNCHECKED: 'unchecked',
});

const PUBLIC_FIELDS = [
  'title',
  'company',
  'location',
  'category',
  'modality',
  'salary',
  'description',
  'url',
];

export function previewExternalSync(jobs, incoming, feedUrl) {
  const url = validateFeedUrl(feedUrl);
  if (!Array.isArray(jobs) || !Array.isArray(incoming)) {
    throw new Error('Dados de vagas inválidos.');
  }

  const fresh = new Map(
    incoming
      .filter((item) => item.feedUrl === url)
      .map((item) => [item.externalKey, item]),
  );
  const tracked = jobs.filter((job) => job.externalFeed === url && job.externalKey);
  const present = tracked.filter((job) => fresh.has(job.externalKey)).length;
  const changed = tracked.filter((job) => {
    const item = fresh.get(job.externalKey);
    return item && PUBLIC_FIELDS.some((key) => (
      String(job[key] ?? '') !== String(item[key] ?? '')
    ));
  }).length;

  return {
    tracked: tracked.length,
    present,
    missing: tracked.length - present,
    changed,
    newJobs: incoming.filter((item) => (
      item.feedUrl === url && !tracked.some((job) => job.externalKey === item.externalKey)
    )).length,
  };
}

export function syncExternalJobs(
  jobs,
  incoming,
  feedUrl,
  now = Date.now(),
  { updateDetails = false } = {},
) {
  const url = validateFeedUrl(feedUrl);
  if (!Array.isArray(jobs) || !Array.isArray(incoming)) {
    throw new Error('Dados de vagas inválidos.');
  }

  const fresh = new Map(
    incoming
      .filter((item) => item.feedUrl === url)
      .map((item) => [item.externalKey, item]),
  );

  return jobs.map((job) => {
    if (job.externalFeed !== url || !job.externalKey) return job;
    const item = fresh.get(job.externalKey);
    const metadata = {
      externalCheck: item ? EXTERNAL_CHECK.PRESENT : EXTERNAL_CHECK.MISSING,
      externalCheckedAt: now,
    };
    if (!item || !updateDetails) return { ...job, ...metadata };

    const updates = Object.fromEntries(
      PUBLIC_FIELDS.map((key) => [key, item[key] ?? '']),
    );
    return { ...job, ...updates, ...metadata };
  });
}
