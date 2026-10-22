const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function assertUuid(value, label) {
  if (!UUID.test(String(value || ''))) throw new Error(`${label} inválido.`);
}

export function publicationLinkKey34_21(ownerId, localRecordId) {
  assertUuid(ownerId, 'Proprietário');
  assertUuid(localRecordId, 'Registro local');
  return `nexo_publication_link:${ownerId}:${localRecordId}`;
}

export function readPublicationLink34_21(storage, ownerId, localRecordId) {
  if (!storage?.getItem) return null;
  const value = storage.getItem(publicationLinkKey34_21(ownerId, localRecordId));
  return UUID.test(String(value || '')) ? value : null;
}

export function storePublicationLink34_21(storage, ownerId, localRecordId, publicPostId) {
  assertUuid(publicPostId, 'Publicação');
  if (!storage?.setItem) throw new Error('Armazenamento indisponível.');
  storage.setItem(publicationLinkKey34_21(ownerId, localRecordId), publicPostId);
  return publicPostId;
}

export function matchingPublishedPost34_21(posts, ownerId, localRecordId) {
  assertUuid(ownerId, 'Proprietário');
  assertUuid(localRecordId, 'Registro local');
  return (Array.isArray(posts) ? posts : []).find((post) => (
    post?.owner_id === ownerId && post?.local_record_id === localRecordId
  )) || null;
}
