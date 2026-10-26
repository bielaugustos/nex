import { unifyCommunityVisibility34_18 } from './communityVisibility34_18.mjs';

export function acceptedCommunityView34_24(localJobs, remotePosts, source = 'Todas') {
  const approved = (Array.isArray(remotePosts) ? remotePosts : [])
    .filter((post) => post?.visibility === 'published' && post?.moderation_status === 'approved')
    .map((post) => ({
      ...post,
      publicPostId: post.publicPostId || post.id,
      id: `public:${post.publicPostId || post.id}`,
      source: 'community',
      publicReadOnly: true,
      communityVisible: true,
    }));
  const local = Array.isArray(localJobs) ? localJobs : [];
  if (source === 'Minhas vagas') return local.filter((job) => job?.source === 'manual');
  const canonical = unifyCommunityVisibility34_18(local, approved, source);
  if (source !== 'Todas') return canonical;
  return canonical.map((job) => {
    const privateCopy = local.find((entry) => entry?.source === 'manual'
      && entry.publicPostId && entry.publicPostId === job.publicPostId);
    if (!privateCopy || job.source !== 'community') return job;
    return {
      ...job,
      id: privateCopy.id,
      source: 'manual',
      publicReadOnly: false,
      myStatus: privateCopy.myStatus,
      notes: privateCopy.notes,
      applicationEvents: privateCopy.applicationEvents,
    };
  });
}
