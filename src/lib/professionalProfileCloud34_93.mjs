const STORAGE_KEY = 'professional-profile';
const SINGLETON_ID = 'default';

async function authenticatedUser(client) {
  if (!client?.auth?.getUser || !client?.from) throw new Error('Supabase não configurado.');
  const { data, error } = await client.auth.getUser();
  if (error || !data?.user?.id) throw new Error('Entre na Conta na Nuvem antes de continuar.');
  return data.user.id;
}

export async function saveProfessionalProfile34_93(client, profile) {
  const userId = await authenticatedUser(client);
  if (!profile || typeof profile !== 'object' || Array.isArray(profile)) throw new Error('Perfil inválido.');
  const payload = {
    user_id: userId,
    storage_key: STORAGE_KEY,
    singleton_id: SINGLETON_ID,
    data: profile,
  };
  const { data, error } = await client.from('nexo_singletons')
    .upsert(payload, { onConflict: 'user_id,storage_key,singleton_id' })
    .select('user_id,storage_key,updated_at').single();
  if (error) {
    const failure = new Error(error.message || 'Falha ao salvar o perfil.');
    failure.code = error.code;
    throw failure;
  }
  if (data?.user_id !== userId || data?.storage_key !== STORAGE_KEY) {
    throw new Error('Supabase não confirmou a gravação.');
  }
  return data;
}

export async function loadProfessionalProfile34_93(client) {
  const userId = await authenticatedUser(client);
  const { data, error } = await client.from('nexo_singletons')
    .select('user_id,data,updated_at')
    .eq('user_id', userId)
    .eq('storage_key', STORAGE_KEY)
    .eq('singleton_id', SINGLETON_ID)
    .maybeSingle();
  if (error) {
    const failure = new Error(error.message || 'Falha ao consultar perfil.');
    failure.code = error.code;
    throw failure;
  }
  if (!data) return null;
  if (
    data.user_id !== userId
    || !data.data
    || typeof data.data !== 'object'
    || Array.isArray(data.data)
  ) {
    throw new Error('Perfil remoto inválido.');
  }
  return { profile: data.data, updatedAt: data.updated_at };
}
