const clean = (value) => String(value ?? '').trim();

function publicPostKey(job) {
  const value = job?.publicPostId ?? job?.id;
  return value == null ? '' : String(value);
}

export function mapCommunityOpportunity34_14(post) {
  const publicPostId = clean(post?.publicPostId ?? post?.id);
  const title = clean(post?.title);
  const company = clean(post?.company);
  if (!publicPostId || !title || !company) return null;

  const applicationUrl = /^https:\/\//i.test(clean(post?.applicationUrl))
    ? clean(post.applicationUrl)
    : null;

  return {
    id: `public:${publicPostId}`,
    publicPostId,
    publicReadOnly: true,
    source: 'community',
    title,
    company,
    location: clean(post?.location),
    category: clean(post?.area || post?.category),
    modality: clean(post?.modality) || 'Não informado',
    contract: clean(post?.contractType || post?.contract),
    type: clean(post?.contractType || post?.type),
    salary: clean(post?.salary),
    description: clean(post?.description),
    applicationUrl,
    url: applicationUrl,
    externalFeed: Boolean(applicationUrl),
    publishedAt: post?.publishedAt || null,
    category: clean(post?.area || post?.category) || 'Outros',
    contract: clean(post?.contractType || post?.contract),
    type: clean(post?.contractType || post?.type),
    salary: clean(post?.salary),
    status: 'Disponível',
    applicationEvents: [],
  };
}

export function mergeCommunityOpportunities34_14(localJobs, publicPosts) {
  const local = Array.isArray(localJobs) ? localJobs : [];
  const remote = Array.isArray(publicPosts) ? publicPosts : [];
  const knownPublicIds = new Set(
    local.map(publicPostKey).filter(Boolean),
  );
  const seenRemoteIds = new Set();
  const additions = [];

  for (const post of remote) {
    const mapped = mapCommunityOpportunity34_14(post);
    if (!mapped || knownPublicIds.has(mapped.publicPostId) || seenRemoteIds.has(mapped.publicPostId)) {
      continue;
    }
    seenRemoteIds.add(mapped.publicPostId);
    additions.push(mapped);
  }

  return [...local, ...additions];
}

export function upsertPrivateApplication34_14(localJobs, updatedJob) {
  const local = Array.isArray(localJobs) ? localJobs : [];
  const updated = mapCommunityOpportunity34_14(updatedJob)
    ? { ...mapCommunityOpportunity34_14(updatedJob), ...updatedJob, publicReadOnly: true }
    : null;
  if (!updated) return local;

  const key = publicPostKey(updated);
  const index = local.findIndex((job) => publicPostKey(job) === key);
  if (index < 0) return [...local, updated];

  const next = [...local];
  next[index] = { ...next[index], ...updated, publicReadOnly: true };
  return next;
}
