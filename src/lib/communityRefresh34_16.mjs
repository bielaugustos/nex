const PRIVATE_KEYS = ['status', 'applicationEvents', 'notes', 'saved', 'archived', 'applicationPreparation'];

export function reconcilePublicCopy34_16(local, remote) {
  if (
    !local
    || !remote
    || !local.publicPostId
    || local.publicPostId !== remote.publicPostId
  ) return local;

  const result = { ...remote };
  const category = result.area || local.category || result.category;
  const modality = result.modality && result.modality !== 'Não informado'
    ? result.modality
    : (local.modality || result.modality);
  const contract = result.contract || result.type || local.contract || local.type || '';
  const salary = result.salary || local.salary || '';
  for (const key of PRIVATE_KEYS) {
    if (Object.prototype.hasOwnProperty.call(local, key)) result[key] = local[key];
  }
  return {
    ...result,
    id: local.id,
    publicPostId: local.publicPostId,
    publicReadOnly: true,
    source: 'community',
    communityVisible: true,
    category,
    modality,
    contract,
    type: contract,
    salary,
  };
}

export function reconcileCommunityCopies34_16(localRows, publicRows) {
  const remoteById = new Map(
    (Array.isArray(publicRows) ? publicRows : [])
      .filter((row) => row?.publicPostId)
      .map((row) => [row.publicPostId, row]),
  );
  return (Array.isArray(localRows) ? localRows : []).map((local) => (
    local?.publicReadOnly && remoteById.has(local.publicPostId)
      ? reconcilePublicCopy34_16(local, remoteById.get(local.publicPostId))
      : local
  ));
}

export function removeMissingCommunityCopies34_16(localRows, publicRows) {
  const remoteIds = new Set(
    (Array.isArray(publicRows) ? publicRows : [])
      .map((row) => String(row?.publicPostId || ''))
      .filter(Boolean),
  );

  return (Array.isArray(localRows) ? localRows : []).filter((local) => (
    local?.source !== 'community' || remoteIds.has(String(local?.publicPostId || ''))
  ));
}
