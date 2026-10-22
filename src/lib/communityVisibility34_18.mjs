const PUBLIC_FIELDS = [
  'title',
  'company',
  'description',
  'location',
  'url',
  'applicationUrl',
  'category',
  'modality',
  'publishedAt',
];

function publicId(row) {
  return row?.publicPostId ? String(row.publicPostId) : '';
}

function mergePublicFields(local, remote) {
  const result = { ...local };
  for (const field of PUBLIC_FIELDS) {
    if (Object.prototype.hasOwnProperty.call(remote, field)) result[field] = remote[field];
  }
  return {
    ...result,
    id: local.id,
    publicPostId: local.publicPostId,
  };
}

export function unifyCommunityVisibility34_18(localRows, remoteRows, source = 'Todas') {
  const local = Array.isArray(localRows) ? localRows : [];
  const remote = Array.isArray(remoteRows) ? remoteRows : [];
  const remoteById = new Map(
    remote
      .filter((row) => publicId(row))
      .map((row) => [publicId(row), row]),
  );
  const represented = new Set();
  const result = [];

  for (const row of local) {
    const id = publicId(row);
    const isManual = row?.source === 'manual';
    const isCommunity = row?.source === 'community';

    if (source === 'manual' && !isManual) continue;
    if (source === 'community' && id && !remoteById.has(id)) continue;

    if (id && remoteById.has(id)) {
      represented.add(id);
      result.push(mergePublicFields(row, remoteById.get(id)));
    } else {
      result.push(row);
    }

    if (source === 'community' && !isManual && !isCommunity && !id) {
      result.pop();
    }
  }

  if (source !== 'manual') {
    for (const row of remote) {
      const id = publicId(row);
      if (id && !represented.has(id)) {
        represented.add(id);
        result.push(row);
      }
    }
  }

  return result;
}
