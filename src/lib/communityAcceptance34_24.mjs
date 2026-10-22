import { unifyCommunityVisibility34_18 } from './communityVisibility34_18.mjs';

export function acceptedCommunityView34_24(localJobs, remotePosts, source = 'Todas') {
  const accepted = (Array.isArray(remotePosts) ? remotePosts : []).filter((post) => (
    post?.visibility === 'published'
    && post?.moderation_status === 'approved'
  ));
  return unifyCommunityVisibility34_18(localJobs, accepted, source);
}
