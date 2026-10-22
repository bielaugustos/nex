import { reconcileTrackedJob34_26 } from './withdrawalSafety34_26.mjs';

export function publicFeed34_28(posts) {
  return (Array.isArray(posts) ? posts : []).filter((post) => (
    post?.visibility === 'published'
    && post?.moderation_status === 'approved'
    && Boolean(post?.published_at)
  ));
}

export function candidateSnapshot34_28(tracked, remote) {
  return reconcileTrackedJob34_26(tracked, remote);
}

export function acceptanceMatrix34_28() {
  return [
    'anonymous-approved-feed',
    'private-tracking',
    'owner-deduplication',
    'owner-withdrawal',
    'archived-hidden',
    'private-history-preserved',
    'cross-account-denial',
    'session-change-abort',
  ];
}
