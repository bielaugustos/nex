// 34.96: only server-confirmed, read-only community posts are public.
const PRIVATE_FIELDS = new Set([
  'status',
  'applicationEvents',
  'notes',
  'saved',
  'archived',
  'applicationPreparation',
  'myStatus',
]);

function publicKey(row) {
  const value = row?.publicPostId;
  return value == null || value === '' ? '' : String(value);
}

function mergePublicCopy(local, remote) {
  const result = { ...remote };
  for (const [key, value] of Object.entries(local)) {
    if (PRIVATE_FIELDS.has(key)) result[key] = value;
  }
  return {
    ...result,
    id: local.id,
    publicPostId: remote.publicPostId,
    source: local.source,
    publicReadOnly: local.source === 'community' ? true : false,
  };
}

export function unifyCommunityVisibility34_18(localRows, remoteRows, source = 'Todas') {
  const local = Array.isArray(localRows) ? localRows : [];
  const remote = (Array.isArray(remoteRows) ? remoteRows : []).filter(
    (row) => row?.source === 'community'
      && row?.publicReadOnly === true
      && row?.communityVisible !== false
      && row?.publicPostId,
  );
  const uniqueRemote = [...new Map(
    remote.map((row) => [String(row.publicPostId), row]),
  ).values()];
  const remoteById = new Map(uniqueRemote.map((row) => [publicKey(row), row]));
  const reconciled = local.map((row) => {
    const remoteCopy = remoteById.get(publicKey(row));
    return remoteCopy ? mergePublicCopy(row, remoteCopy) : row;
  });
  const localPublicIds = new Set(
    reconciled.map(publicKey).filter(Boolean),
  );
  const additions = uniqueRemote.filter((row) => !localPublicIds.has(publicKey(row)));

  const community = [
    ...reconciled.filter((row) => (
      row?.source === 'community'
        ? (!publicKey(row) || remoteById.has(publicKey(row)))
        : Boolean(remoteById.has(publicKey(row)))
    )),
    ...additions,
  ];

  if (source === 'community') return community;

  const manual = reconciled.filter((row) => row?.source === 'manual');
  if (source === 'manual') return manual;

  return [
    ...reconciled,
    ...additions,
  ];
}
