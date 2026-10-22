export const FILTERS_33_18 = Object.freeze([
  'all',
  'pending',
  'approved',
  'published',
  'archived',
  'rejected',
]);

export const LABELS_33_18 = Object.freeze({
  pending: 'Aguardando revisão',
  approved: 'Aprovado para publicar',
  published: 'Publicado',
  archived: 'Arquivado',
  rejected: 'Rejeitado',
  draft: 'Rascunho',
});

export function status33_18(row) {
  if (row?.visibility === 'archived') return 'archived';
  if (row?.visibility === 'published' && row?.moderation_status === 'approved') {
    return 'published';
  }
  if (row?.moderation_status === 'rejected') return 'rejected';
  if (row?.moderation_status === 'approved') return 'approved';
  return 'pending';
}

export function filterJobs33_18(rows, filter = 'all', query = '') {
  const selected = FILTERS_33_18.includes(filter) ? filter : 'all';
  const normalizedQuery = String(query || '').trim().toLocaleLowerCase('pt-BR');
  return (Array.isArray(rows) ? rows : []).filter((row) => (
    (selected === 'all' || status33_18(row) === selected)
    && (!normalizedQuery || [row.title, row.company_name, row.location_label]
      .some((value) => String(value || '').toLocaleLowerCase('pt-BR').includes(normalizedQuery)))
  ));
}

export function countStatuses33_18(rows) {
  return Object.fromEntries(
    FILTERS_33_18.map((filter) => [filter, filterJobs33_18(rows, filter).length]),
  );
}

export function canPublish33_18(row) {
  return row?.visibility === 'draft' && row?.moderation_status === 'approved';
}

export function canArchive33_18(row) {
  return row?.visibility === 'draft' || row?.visibility === 'published';
}
