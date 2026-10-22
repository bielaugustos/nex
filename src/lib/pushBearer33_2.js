import { supabase } from './supabaseClient.js';

export async function getPushBearer33_2() {
  if (!supabase) throw new Error('Supabase indisponível');
  const { data, error } = await supabase.auth.getSession();
  if (error || !data?.session?.access_token) {
    throw new Error('Entre na sua conta para usar notificações.');
  }
  return data.session.access_token;
}
