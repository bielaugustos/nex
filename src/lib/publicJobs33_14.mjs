const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const FIELDS_33_14 = 'id,title,company_name,location_label,area,modality,contract_type,salary,description,application_url,published_at,moderation_status,visibility';

export function mapPublicPost33_14(row) {
  if (
    !row
    || typeof row.id !== 'string'
    || !UUID.test(row.id)
    || row.visibility !== 'published'
    || row.moderation_status !== 'approved'
  ) return null;
  const title = typeof row.title === 'string' ? row.title.trim() : '';
  const company = typeof row.company_name === 'string' ? row.company_name.trim() : '';
  if (!title || !company) return null;
  const applicationUrl = typeof row.application_url === 'string'
    && /^https:\/\//i.test(row.application_url)
    ? row.application_url
    : null;
  return Object.freeze({
    id: `public:${row.id}`,
    publicPostId: row.id,
    title,
    company,
    location: row.location_label || '',
    area: typeof row.area === 'string' ? row.area.trim() : '',
    modality: typeof row.modality === 'string' ? row.modality.trim() : '',
    contractType: typeof row.contract_type === 'string' ? row.contract_type.trim() : '',
    salary: typeof row.salary === 'string' ? row.salary.trim() : '',
    description: row.description || '',
    applicationUrl,
    publishedAt: row.published_at || null,
  });
}

export async function fetchApprovedPublicJobs33_14(client, { limit = 20 } = {}) {
  if (!client?.from) throw new Error('Supabase indisponível');
  const safeLimit = Math.max(1, Math.min(50, Number.isInteger(limit) ? limit : 20));
  const { data, error } = await client
    .from('nexo_public_job_posts')
    .select(FIELDS_33_14)
    .eq('visibility', 'published')
    .eq('moderation_status', 'approved')
    .order('published_at', { ascending: false })
    .limit(safeLimit);
  if (error) throw new Error('Não foi possível consultar os anúncios públicos.');
  return (Array.isArray(data) ? data : []).map(mapPublicPost33_14).filter(Boolean);
}
