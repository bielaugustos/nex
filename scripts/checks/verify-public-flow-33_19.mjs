import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXO_TEST_SUPABASE_URL;
const key = process.env.NEXO_TEST_SUPABASE_ANON_KEY;
const token = process.env.NEXO_TEST_OWNER_ACCESS_TOKEN;

if (!url || !key || !token || !url.startsWith('https://')) {
  console.error(
    'INCOMPLETO: configure NEXO_TEST_SUPABASE_URL, NEXO_TEST_SUPABASE_ANON_KEY e NEXO_TEST_OWNER_ACCESS_TOKEN em ambiente de homologação.',
  );
  process.exit(2);
}

const baseOptions = {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
};
const anonymous = createClient(url, key, baseOptions);
const owner = createClient(url, key, {
  ...baseOptions,
  global: { headers: { Authorization: `Bearer ${token}` } },
});
let failures = 0;

async function check(label, client, select, validate) {
  try {
    const { data, error } = await client
      .from('nexo_public_job_posts')
      .select(select)
      .limit(50);
    if (error || !validate(data || [])) throw new Error('check failed');
    console.log(`PASS ${label} (${data?.length || 0} registros)`);
  } catch {
    console.log(`FAIL ${label}`);
    failures += 1;
  }
}

await check(
  'anônimo só vê publicados e aprovados',
  anonymous,
  'id,visibility,moderation_status',
  (rows) => rows.every((row) => (
    row.visibility === 'published' && row.moderation_status === 'approved'
  )),
);

const { data: user, error: authError } = await owner.auth.getUser(token);
if (authError || !user?.user?.id) {
  console.log('FAIL token de proprietário');
  failures += 1;
} else {
  const { data, error } = await owner
    .from('nexo_public_job_posts')
    .select('id,owner_id,visibility,moderation_status')
    .eq('owner_id', user.user.id)
    .limit(50);
  if (error || !data?.every((row) => row.owner_id === user.user.id)) {
    console.log('FAIL listagem de proprietário');
    failures += 1;
  } else {
    console.log(`PASS listagem de proprietário (${data.length} registros)`);
  }
}

console.log(
  'PENDENTE: criar, aprovar, publicar, denunciar, editar, arquivar, revogar e validar Push via roteiro manual.',
);
process.exitCode = failures ? 1 : 0;
