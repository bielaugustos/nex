// 34.96: only server-confirmed, read-only community posts are public.
export function unifyCommunityVisibility34_18(localRows, remoteRows, source = 'Todas') {
  const local = Array.isArray(localRows) ? localRows : [];
  const remote = (Array.isArray(remoteRows) ? remoteRows : []).filter(
    (row) => row?.source === 'community'
      && row?.publicReadOnly === true
      && row?.communityVisible === true
      && row?.publicPostId,
  );
  const uniqueRemote = [...new Map(
    remote.map((row) => [String(row.publicPostId), row]),
  ).values()];

  if (source === 'community') return uniqueRemote;

  const manual = local.filter((row) => row?.source === 'manual');
  if (source === 'manual') return manual;

  const remoteIds = new Set(uniqueRemote.map((row) => String(row.publicPostId)));
  return [
    ...manual.filter((row) => !row.publicPostId || !remoteIds.has(String(row.publicPostId))),
    ...uniqueRemote,
  ];
}
