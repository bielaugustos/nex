import { validatePost33_16 } from './ownedPublicJobs33_16_17.mjs';
import {
  classifyPublicationError34_19,
  submitOnce34_19,
} from './jobQuota34_19.mjs';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const FIELDS = 'id,owner_id,local_record_id,visibility,moderation_status,title,company_name,location_label,area,modality,contract_type,salary,description,application_url';

export function fromLocal34_11(job) {
  return validatePost33_16({
    title: job?.title,
    company_name: job?.company,
    location_label: job?.location,
    area: job?.category,
    modality: job?.modality,
    contract_type: job?.type,
    salary: job?.salary,
    description: job?.description || '',
    application_url: job?.url || null,
  });
}

async function owner(client) {
  if (!client?.auth?.getUser || !client?.from) throw new Error('Supabase indisponível.');
  const { data, error } = await client.auth.getUser();
  if (error || !UUID.test(data?.user?.id || '')) {
    const cause = new Error('Entre na sua conta antes de compartilhar.');
    cause.kind = 'auth_required';
    throw cause;
  }
  return data.user.id;
}

export function shareLocal34_11(client, job) {
  return submitOnce34_19(client, job?.id, () => performShare34_19(client, job, false));
}

export function shareWithIdentity34_21(client, job) {
  return submitOnce34_19(client, job?.id, () => performShare34_19(client, job, true));
}

async function performShare34_19(client, job, persistentIdentity) {
  const ownerId = await owner(client);
  const check = fromLocal34_11(job);
  if (!check.valid) throw new Error(check.errors.join(' '));

  let oldPostId = job?.publicPostId;
  if (persistentIdentity && UUID.test(job?.id || '') && !UUID.test(oldPostId || '')) {
    const table = client.from('nexo_public_job_posts');
    if (typeof table.select === 'function') {
      const existing = await table
        .select(FIELDS)
        .eq('owner_id', ownerId)
        .eq('local_record_id', job.id)
        .maybeSingle();
      if (existing.error) {
        const cause = new Error('Não foi possível localizar a publicação existente.');
        cause.code = existing.error.code;
        throw cause;
      }
      oldPostId = existing.data?.id;
    }
  }
  const identity = persistentIdentity ? { local_record_id: job?.id } : {};
  const request = UUID.test(oldPostId || '')
    ? client
      .from('nexo_public_job_posts')
      .update({ ...check.data, ...identity, visibility: 'draft' })
      .eq('id', oldPostId)
      .eq('owner_id', ownerId)
      .select(FIELDS)
      .maybeSingle()
    : client
      .from('nexo_public_job_posts')
      .insert({
        ...check.data,
        ...identity,
        owner_id: ownerId,
        visibility: 'draft',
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
