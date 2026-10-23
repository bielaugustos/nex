const norm = (value) => (typeof value === 'string' ? value.toLowerCase() : '');

export function inspectJobSync34_59(localJobs, remotePosts) {
  if (!Array.isArray(localJobs) || !Array.isArray(remotePosts)) {
    throw new Error('Coleções indisponíveis: sincronização bloqueada.');
  }
  const byPostId = new Map();
  const duplicateRemoteIds = new Set();
  for (const remote of remotePosts) {
    const id = norm(remote?.id);
    if (!id) continue;
    if (byPostId.has(id)) duplicateRemoteIds.add(id);
    else byPostId.set(id, remote);
  }

  const seenLocals = new Set();
  const seenLinks = new Map();
  const issues = [];
  let privateCount = 0;
  let linkedCount = 0;

  for (const job of localJobs) {
    const localId = norm(job?.id);
    if (!localId || seenLocals.has(localId)) {
      issues.push({ type: 'duplicate_or_missing_local_id', localId });
      continue;
    }
    seenLocals.add(localId);
    const postId = norm(job?.publicPostId);
    if (!postId) {
      privateCount += 1;
      continue;
    }
    linkedCount += 1;
    if (seenLinks.has(postId)) issues.push({ type: 'duplicate_public_link', localId, postId });
    seenLinks.set(postId, localId);
    if (duplicateRemoteIds.has(postId)) {
      issues.push({ type: 'duplicate_remote_id', localId, postId });
      continue;
    }
    const remote = byPostId.get(postId);
    if (!remote) {
      issues.push({ type: 'remote_not_visible_or_missing', localId, postId });
      continue;
    }
    if (norm(remote.local_record_id) && norm(remote.local_record_id) !== localId) {
      issues.push({ type: 'local_record_mismatch', localId, postId });
    }
    const localArchived = job.communityPublishState === 'archived';
    const remoteArchived = remote.visibility === 'archived';
    if (localArchived !== remoteArchived) {
      issues.push({ type: 'archive_state_mismatch', localId, postId });
    }
    const remoteVisible = remote.visibility === 'published'
      && (remote.moderation_status === undefined || remote.moderation_status === 'approved');
    if (!remoteArchived && Boolean(job.communityVisible) !== remoteVisible) {
      issues.push({ type: 'visibility_mismatch', localId, postId });
    }
  }

  return {
    localCount: localJobs.length,
    privateCount,
    linkedCount,
    issues,
    needsReview: issues.length > 0,
  };
}

export function inspectPersistedJobs34_59(storage, ownerId) {
  if (!storage?.getItem || !/^[0-9a-f]{8}-[0-9a-f-]{27,}$/i.test(ownerId || '')) {
    throw new Error('Storage/usuário inválidos.');
  }
  const key = `nexo:account:${ownerId.toLowerCase()}:nexo_jobs`;
  const text = storage.getItem(key);
  if (text === null) return { status: 'missing', jobs: null };
  try {
    const jobs = JSON.parse(text);
    if (!Array.isArray(jobs)) throw new Error('Not array');
    return { status: 'ok', jobs };
  } catch {
    return { status: 'corrupt', jobs: null };
  }
}
