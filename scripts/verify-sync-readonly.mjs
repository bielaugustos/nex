/**
 * NEXO 32.3.11 - auditoria somente leitura.
 *
 * Execute em um browser console com a sessao Supabase ativa, passando o
 * cliente: await verifySyncReadOnly(supabase)
 *
 * Nunca use service_role nem inclua chaves neste modulo.
 */
export const SYNC_TABLES = Object.freeze(['nexo_sessions', 'nexo_diary_entries']);

export async function verifySyncReadOnly(client) {
  if (!client?.auth?.getUser || !client?.from) {
    throw new Error('Cliente Supabase necessario.');
  }

  const { data: auth, error: authError } = await client.auth.getUser();
  if (authError || !auth?.user?.id) {
    throw new Error('Sessao Supabase nao autenticada.');
  }

  const owner = auth.user.id;
  const rows = [];

  for (const table of SYNC_TABLES) {
    const { data, error } = await client
      .from(table)
      .select('id,user_id,revision,deleted_at')
      .order('id', { ascending: true })
      .limit(1000);

    if (error) throw new Error(`${table}: ${error.message}`);
    if (!Array.isArray(data)) throw new Error(`${table}: retorno inesperado.`);

    const foreign = data.filter((item) => item.user_id !== owner);
    const malformed = data.filter(
      (item) => !Number.isSafeInteger(Number(item.revision)) || Number(item.revision) < 1,
    );

    rows.push({
      table,
      visible: data.length,
      foreign: foreign.length,
      invalidRevisions: malformed.length,
      softDeleted: data.filter((item) => item.deleted_at != null).length,
      pageCapped: data.length === 1000,
    });
  }

  const { data: after, error: afterError } = await client.auth.getUser();
  if (afterError || after?.user?.id !== owner) {
    throw new Error('Sessao mudou durante a auditoria.');
  }

  if (rows.some((item) => item.foreign || item.invalidRevisions)) {
    throw new Error('Bloqueio: dados de outro proprietario ou revisao invalida.');
  }

  return {
    authenticated: true,
    userFingerprint: `${owner.slice(0, 8)}...`,
    rows,
    note: 'Verificacao somente leitura. Nao comprova RLS negativo nem consulta alem das primeiras 1000 linhas por tabela.',
  };
}
