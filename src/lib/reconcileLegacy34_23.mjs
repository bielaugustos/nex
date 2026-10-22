const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function validId(value) {
  return UUID.test(String(value || ''));
}

function ownPosts(remotePosts, ownerId) {
  return (Array.isArray(remotePosts) ? remotePosts : []).filter((post) => (
    post?.owner_id === ownerId
  ));
}

export function planLegacyLinks34_23(localJobs, remotePosts, ownerId) {
  const local = Array.isArray(localJobs) ? localJobs : [];
  const remote = ownPosts(remotePosts, ownerId);
  const links = [];
  const unmatchedLocal = [];
  const ambiguous = [];

  for (const job of local) {
    const byPublicId = validId(job?.publicPostId)
      ? remote.filter((post) => post.id === job.publicPostId)
      : [];
    const byLocalId = validId(job?.id)
      ? remote.filter((post) => post.local_record_id === job.id)
      : [];
    const candidates = [...new Map(
      [...byPublicId, ...byLocalId].map((post) => [post.id, post]),
    ).values()];

    if (byPublicId.length > 1 || byLocalId.length > 1
      || (byPublicId[0] && byLocalId[0] && byPublicId[0].id !== byLocalId[0].id)) {
      ambiguous.push({ local: job, candidates });
      continue;
    }

    const post = candidates[0];
    if (!post) {
      unmatchedLocal.push(job);
      continue;
    }

    links.push({
      local: job,
      remote: post,
      localId: String(job.id || '').toLowerCase(),
      publicPostId: String(post.id || '').toLowerCase(),
      needsBackfill: post.local_record_id !== job.id,
      alreadyInDatabase: post.local_record_id === job.id,
    });
  }

  return {
    links,
    unmatchedLocal,
    ambiguous,
    writesPerformed: 0,
  };
}

export async function inspectOwnLegacyPosts34_23(client, localJobs) {
  if (!client?.auth?.getUser || !client?.from) throw new Error('Supabase indisponível.');
  const first = await client.auth.getUser();
  const ownerId = first?.data?.user?.id;
  if (!validId(ownerId)) throw new Error('Entre na sua conta para revisar publicações.');

  const result = await client
    .from('nexo_public_job_posts')
    .select('*')
    .eq('owner_id', ownerId)
    .limit(200);
  if (result.error) throw new Error('Não foi possível consultar suas publicações.');

  const second = await client.auth.getUser();
  if (second?.data?.user?.id !== ownerId) {
    throw new Error('A conta mudou durante a consulta.');
  }

  return planLegacyLinks34_23(localJobs, result.data, ownerId);
}
