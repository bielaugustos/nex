const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const OWN_FIELDS = 'id,owner_id,title,company_name,location_label,area,modality,contract_type,salary,description,application_url,visibility,moderation_status,created_at,updated_at,published_at';

function safeText(value, max) {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

export function validatePost33_16(raw) {
  const title = safeText(raw?.title, 121);
  const company_name = safeText(raw?.company_name, 121);
  const description = safeText(raw?.description, 5001);
  const location_label = safeText(raw?.location_label, 121) || null;
  const area = safeText(raw?.area, 81) || null;
  const modality = safeText(raw?.modality, 81) || null;
  const contract_type = safeText(raw?.contract_type ?? raw?.type, 81) || null;
  const salary = safeText(raw?.salary, 81) || null;
  const application_url = safeText(raw?.application_url, 1001) || null;
  const errors = [];
  if (title.length < 3 || title.length > 120) errors.push('Título: 3 a 120 caracteres.');
  if (company_name.length < 2 || company_name.length > 120) errors.push('Empresa: 2 a 120 caracteres.');
  if (description.length < 10 || description.length > 5000) errors.push('Descrição: 10 a 5000 caracteres.');
  if (location_label?.length > 120) errors.push('Localização muito longa.');
  if (area?.length > 80) errors.push('Área muito longa.');
  if (modality?.length > 80) errors.push('Modalidade muito longa.');
  if (contract_type?.length > 80) errors.push('Modelo de contrato muito longo.');
  if (salary?.length > 80) errors.push('Valor salarial muito longo.');
  if (application_url && (application_url.length > 1000 || !/^https:\/\/[^\s]+$/i.test(application_url))) {
    errors.push('Use um link HTTPS válido.');
  }
  return {
    valid: errors.length === 0,
    errors,
    data: {
      title, company_name, description, location_label, area, modality,
      contract_type, salary, application_url,
    },
  };
}

async function verified(client) {
  if (!client?.auth?.getUser || !client?.from) throw new Error('Supabase indisponível');
  const { data, error } = await client.auth.getUser();
  if (error || !UUID.test(data?.user?.id || '')) {
    throw new Error('Entre na sua conta para gerenciar anúncios.');
  }
  return data.user.id;
}

function failure(error) {
  if (error) throw new Error('Operação não concluída. Confira a conexão e as permissões do anúncio.');
}

export async function createDraft33_16(client, form) {
  const owner = await verified(client);
  const check = validatePost33_16(form);
  if (!check.valid) throw new Error(check.errors.join(' '));
  const { data, error } = await client
    .from('nexo_public_job_posts')
    .insert({
      ...check.data,
      owner_id: owner,
      visibility: 'draft',
      moderation_status: 'pending',
    })
    .select(OWN_FIELDS)
    .single();
  failure(error);
  if (data?.owner_id !== owner || data?.visibility !== 'draft') {
    throw new Error('Resposta inesperada do servidor.');
  }
  return data;
}

export async function listMine33_17(client) {
  const owner = await verified(client);
  const { data, error } = await client
    .from('nexo_public_job_posts')
    .select(OWN_FIELDS)
    .eq('owner_id', owner)
    .order('created_at', { ascending: false })
    .limit(50);
  failure(error);
  return (data || []).filter((item) => item.owner_id === owner);
}

async function mutate(client, id, changes, allowed) {
  const owner = await verified(client);
  if (!UUID.test(id || '')) throw new Error('Identificador inválido.');
  const { data, error } = await client
    .from('nexo_public_job_posts')
    .update(changes)
    .eq('id', id)
    .eq('owner_id', owner)
    .in('visibility', allowed)
    .select(OWN_FIELDS)
    .maybeSingle();
  failure(error);
  if (!data) throw new Error('Anúncio não encontrado ou estado desatualizado.');
  if (data.owner_id !== owner) throw new Error('Identidade inconsistente.');
  return data;
}

export async function editPost33_17(client, id, form) {
  const check = validatePost33_16(form);
  if (!check.valid) throw new Error(check.errors.join(' '));
  return mutate(client, id, check.data, ['draft', 'published', 'archived']);
}

export async function archivePost33_17(client, id) {
  return mutate(client, id, { visibility: 'archived', published_at: null }, ['draft', 'published']);
}

export async function publishApproved33_17(client, id) {
  const owner = await verified(client);
  if (!UUID.test(id || '')) throw new Error('Identificador inválido.');
  const { data, error } = await client
    .from('nexo_public_job_posts')
    .update({ visibility: 'published', published_at: new Date().toISOString() })
    .eq('id', id)
    .eq('owner_id', owner)
    .eq('moderation_status', 'approved')
    .eq('visibility', 'draft')
    .select(OWN_FIELDS)
    .maybeSingle();
  failure(error);
  if (!data) throw new Error('A publicação exige aprovação e um rascunho atualizado.');
  return data;
}
