import { validatePost33_16 } from './ownedPublicJobs33_16_17.mjs';
import {
  classifyPublicationError34_19,
  submitOnce34_19,
} from './jobQuota34_19.mjs';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const FIELDS = 'id,owner_id,visibility,moderation_status,title,company_name,description,application_url';

export function fromLocal34_11(job) {
  return validatePost33_16({
    title: job?.title,
    company_name: job?.company,
    location_label: job?.location,
    description: job?.description || '',
    application_url: job?.url || null,
  });
}

async function owner(client) {
  if (!client?.auth?.getUser || !client?.from) throw new Error('Supabase indisponível.');
  const { data, error } = await client.auth.getUser();
  if (error || !UUID.test(data?.user?.id || '')) {
    throw new Error('Entre na sua conta antes de compartilhar.');
  }
  return data.user.id;
}

export function shareLocal34_11(client, job) {
  return submitOnce34_19(client, job?.id, () => performShare34_19(client, job));
}

async function performShare34_19(client, job) {
  const ownerId = await owner(client);
  const check = fromLocal34_11(job);
  if (!check.valid) throw new Error(check.errors.join(' '));

  const oldPostId = job?.publicPostId;
  const request = UUID.test(oldPostId || '')
    ? client
      .from('nexo_public_job_posts')
      .update({ ...check.data, visibility: 'published' })
      .eq('id', oldPostId)
      .eq('owner_id', ownerId)
      .select(FIELDS)
      .maybeSingle()
    : client
      .from('nexo_public_job_posts')
      .insert({
        ...check.data,
        owner_id: ownerId,
        visibility: 'published',
      })
      .select(FIELDS)
      .single();
  const { data, error } = await request;
  if (error) {
    const info = classifyPublicationError34_19(error);
    const cause = new Error(info.message);
    cause.code = error.code;
    cause.kind = info.kind;
    throw cause;
  }
  if (!data || data.owner_id !== ownerId || !UUID.test(data.id || '')) {
    throw new Error('Não foi possível compartilhar. Confira a conta, a conexão e as políticas do Supabase.');
  }
  if (!['published', 'draft'].includes(data.visibility)) {
    throw new Error('Estado inesperado de publicação.');
  }
  return {
    id: data.id,
    visibility: data.visibility,
    moderationStatus: data.moderation_status,
  };
}

export async function unshareLocal34_11(client, job) {
  const ownerId = await owner(client);
  if (!UUID.test(job?.publicPostId || '')) {
    throw new Error('A vaga não está vinculada a uma publicação remota.');
  }
  const { data, error } = await client
    .from('nexo_public_job_posts')
    .update({ visibility: 'archived', published_at: null })
    .eq('id', job.publicPostId)
    .eq('owner_id', ownerId)
    .select(FIELDS)
    .maybeSingle();
  if (error || !data || data.owner_id !== ownerId) {
    throw new Error('Não foi possível retirar o anúncio do mural.');
  }
  return data;
}
