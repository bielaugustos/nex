const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function authenticatedOwner(client) {
  if (!client?.auth?.getUser || !client?.from) throw new Error('Supabase indisponível.');
  const { data, error } = await client.auth.getUser();
  const ownerId = data?.user?.id;
  if (error || !UUID.test(ownerId || '')) {
    throw new Error('Entre na conta para gerenciar a publicação.');
  }
  return ownerId;
}

export function mergeOwnedPublication35_01(local, remote) {
  if (!remote || !local) return local;
  if (local.publicPostId && local.publicPostId !== remote.id) return local;

  const isPublic = remote.visibility === 'published'
    && remote.moderation_status === 'approved';
  const state = isPublic
    ? 'published'
    : remote.visibility === 'archived'
      ? 'archived'
      : 'pending';

  return {
    ...local,
    publicPostId: remote.id,
    communityVisible: isPublic,
    communityPublishState: state,
  };
}

export function reconcileOwnedPublications35_01(localJobs, remotePosts, ownerId) {
  const local = Array.isArray(localJobs) ? localJobs : [];
  const remote = Array.isArray(remotePosts) ? remotePosts : [];
  const owned = remote.filter((post) => post?.owner_id === ownerId);
  const byLocal = new Map(
    owned.filter((post) => post.local_record_id)
      .map((post) => [String(post.local_record_id), post]),
  );
  const byPost = new Map(owned.map((post) => [String(post.id), post]));

  return local.map((job) => {
    if (!job?.id || job.source === 'community') return job;

    const linked = job.publicPostId
      ? byPost.get(String(job.publicPostId))
      : byLocal.get(String(job.id));
    if (
      job.publicPostId
      && !linked
      && byLocal.has(String(job.id))
    ) return job;
    if (!linked) {
      return job.publicPostId
        ? { ...job, communityVisible: false, communityPublishState: 'archived' }
        : job;
    }
    if (
      linked.local_record_id
      && String(linked.local_record_id) !== String(job.id)
    ) return job;
    return mergeOwnedPublication35_01(job, linked);
  });
}

export function mergeOwnedJobMetrics35_03(localJobs, metricRows, remotePosts = []) {
  const metricsByPost = new Map(
    (Array.isArray(metricRows) ? metricRows : [])
      .filter((row) => row?.post_id)
      .map((row) => [String(row.post_id), row]),
  );
  const postByLocalId = new Map(
    (Array.isArray(remotePosts) ? remotePosts : [])
      .filter((post) => post?.local_record_id && post?.id)
      .map((post) => [String(post.local_record_id), String(post.id)]),
  );

  return (Array.isArray(localJobs) ? localJobs : []).map((job) => {
    const postId = job?.publicPostId || postByLocalId.get(String(job?.id || ''));
    const metric = metricsByPost.get(String(postId || ''));
    if (!metric) return job;
    return {
      ...job,
      viewsCount: Number(metric.views) || 0,
      candidatesCount: Number(metric.candidates_in_process) || 0,
      closedCandidatesCount: Number(metric.closed) || 0,
    };
  });
}

export async function fetchOwnedPublications35_01(client) {
  const ownerId = await authenticatedOwner(client);
  const { data, error } = await client
    .from('nexo_public_job_posts')
    .select('id,owner_id,local_record_id,visibility,moderation_status')
    .eq('owner_id', ownerId)
    .limit(500);
  if (error) throw new Error('Falha ao consultar suas publicações.');
  return { ownerId, posts: data || [] };
}

export async function fetchOwnedJobMetrics35_03(client) {
  await authenticatedOwner(client);
  const { data, error } = await client.rpc('nexo_my_job_metrics_35_03');
  if (error) throw new Error('Falha ao consultar as métricas das vagas.');
  return Array.isArray(data) ? data : [];
}

export async function deleteOwnedPublication35_01(client, postId, localId) {
  if (!UUID.test(String(postId || ''))) throw new Error('Vínculo remoto inválido.');
  const normalizedLocalId = String(localId ?? '').trim();
  if (!normalizedLocalId) throw new Error('Vínculo local inválido.');

  const ownerId = await authenticatedOwner(client);
  const { data: existing, error: fetchError } = await client
    .from('nexo_public_job_posts')
    .select('id,owner_id,local_record_id')
    .eq('id', postId)
    .eq('owner_id', ownerId)
    .maybeSingle();
  if (fetchError) {
    throw new Error('Não foi possível verificar a publicação antes de excluir.');
  }
  if (!existing) return { removed: true, alreadyAbsent: true };
  if (
    existing.local_record_id
    && String(existing.local_record_id) !== normalizedLocalId
  ) {
    throw new Error('Vínculo remoto divergente. Exclusão bloqueada.');
  }

  const { data, error } = await client
    .from('nexo_public_job_posts')
    .delete()
    .eq('id', postId)
    .eq('owner_id', ownerId)
    .select('id')
    .maybeSingle();
  if (error || data?.id !== postId) {
    throw new Error('Supabase não confirmou a exclusão remota. Vaga local preservada.');
  }
  return { removed: true, alreadyAbsent: false };
}
