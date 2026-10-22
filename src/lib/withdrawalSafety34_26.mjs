export function isPubliclyVisible34_26(post) {
  return post?.visibility === 'published'
    && post?.moderation_status === 'approved'
    && Boolean(post?.published_at);
}

export function reconcileTrackedJob34_26(tracked, remote) {
  if (!tracked || typeof tracked !== 'object') throw new Error('Acompanhamento inválido.');
  const owned = { ...tracked };
  if (!remote || !isPubliclyVisible34_26(remote)) {
    return {
      ...owned,
      publicListingUnavailable: true,
      applicationUrl: null,
      publicReadOnly: true,
    };
  }
  return {
    ...owned,
    publicListingUnavailable: false,
    publicReadOnly: true,
    publicTitle: remote.title,
    publicCompany: remote.company_name,
    applicationUrl: remote.application_url || null,
  };
}

export function decideWithdrawal34_26({
  ownerId,
  verifiedUserId,
  postOwnerId,
  postId,
  confirmed,
}) {
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  if (
    !uuid.test(ownerId || '')
    || !uuid.test(postId || '')
    || ownerId !== verifiedUserId
    || ownerId !== postOwnerId
    || confirmed !== true
  ) {
    throw new Error('Retirada exige proprietário verificado e confirmação.');
  }
  return { id: postId, visibility: 'archived' };
}
