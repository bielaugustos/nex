import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

export function configFromEnv(env = process.env) {
  const url = env.NEXO_TEST_SUPABASE_URL;
  const key = env.NEXO_TEST_SUPABASE_ANON_KEY;
  const tokenA = env.NEXO_TEST_JWT_A;
  const tokenB = env.NEXO_TEST_JWT_B;
  const postId = env.NEXO_TEST_POST_ID;
  if (!url || !key || !tokenA || !tokenB || !postId) {
    throw new Error('Configure URL, ANON_KEY, JWT_A, JWT_B e POST_ID de homologação.');
  }
  const parsed = new URL(url);
  if (parsed.protocol !== 'https:') throw new Error('Use apenas HTTPS.');
  if (tokenA === tokenB) throw new Error('JWT_A e JWT_B precisam ser de contas diferentes.');
  if (!/^[0-9a-f]{8}-[0-9a-f-]{27,}$/i.test(postId)) throw new Error('POST_ID deve ser UUID.');
  return {
    url: parsed.origin,
    key,
    tokenA,
    tokenB,
    postId,
    liveWrite: env.NEXO_TEST_ENABLE_WRITES === 'yes',
  };
}

async function request(config, token, method = 'GET', payload) {
  const url = `${config.url}/rest/v1/nexo_public_job_posts?id=eq.${encodeURIComponent(config.postId)}&select=id,owner_id,visibility,moderation_status,title`;
  const headers = {
    apikey: config.key,
    ...(token ? { authorization: `Bearer ${token}` } : {}),
    ...(payload ? { 'content-type': 'application/json', prefer: 'return=representation' } : {}),
  };
  const response = await fetch(url, {
    method,
    headers,
    ...(payload ? { body: JSON.stringify(payload) } : {}),
  });
  const body = await response.text();
  let json = null;
  try {
    json = JSON.parse(body);
  } catch {
    // The response body is intentionally not returned.
  }
  return {
    status: response.status,
    ok: response.ok,
    data: Array.isArray(json) ? json : [],
    error: response.ok ? null : `HTTP ${response.status}`,
  };
}

async function currentUser(config, token) {
  const response = await fetch(`${config.url}/auth/v1/user`, {
    headers: {
      apikey: config.key,
      authorization: `Bearer ${token}`,
    },
  });
  if (!response.ok) throw new Error('Não foi possível validar identidade no Supabase Auth.');
  const data = await response.json();
  if (!data?.id) throw new Error('Identidade Auth ausente.');
  return data.id;
}

export async function runRlsMatrix(config, { write = false, confirmId } = {}) {
  const [ownerA, ownerB] = await Promise.all([
    currentUser(config, config.tokenA),
    currentUser(config, config.tokenB),
  ]);
  if (ownerA === ownerB) throw new Error('JWTs pertencem à mesma conta.');

  const [anonymous, accountA, accountB] = await Promise.all([
    request(config, null),
    request(config, config.tokenA),
    request(config, config.tokenB),
  ]);
  const accountRow = accountA.data[0];
  const results = [
    {
      name: 'Fixture pertence à conta A',
      pass: accountA.ok && accountA.data.length === 1 && accountRow?.owner_id === ownerA,
    },
    { name: 'Consulta conta B', pass: accountB.ok },
    { name: 'Consulta anônima', pass: anonymous.ok },
    {
      name: 'Visibilidade anônima de publicação aprovada',
      pass: !accountRow
        || accountRow.visibility !== 'published'
        || accountRow.moderation_status !== 'approved'
        || anonymous.data.length === 1,
    },
  ];

  if (accountRow && write) {
    const isOwnedByA = accountRow.owner_id === ownerA;
    if (!config.liveWrite || confirmId !== config.postId || !isOwnedByA) {
      throw new Error('Mutação bloqueada: habilite escrita e confirme um fixture da conta A.');
    }
    const attempted = await request(
      config,
      config.tokenB,
      'PATCH',
      { title: `NEXO-UNAUTHORIZED-${config.postId.slice(0, 8)}` },
    );
    results.push({
      name: 'Conta B não pode editar vaga de A',
      pass: !attempted.ok || attempted.data.length === 0,
    });
  }

  return {
    status: results.every((result) => result.pass) ? 'LOCAL_HOMOLOGATION_PASS' : 'REVIEW_REQUIRED',
    results,
    mode: write ? 'isolated_mutation_test' : 'read_only',
    note: 'A leitura de um fixture não substitui a matriz completa de permissões.',
  };
}

if (
  process.argv[1]
  && pathToFileURL(resolve(process.argv[1])).href === import.meta.url
) {
  try {
    const config = configFromEnv();
    const write = process.argv.includes('--enable-test-write');
    const confirmId = process.env.NEXO_TEST_CONFIRM_POST_ID;
    const result = await runRlsMatrix(config, { write, confirmId });
    for (const row of result.results) console.log(row.pass ? 'PASS' : 'FAIL', row.name);
    console.log('MODE', result.mode, 'RESULT', result.status);
    if (result.status !== 'LOCAL_HOMOLOGATION_PASS') process.exitCode = 2;
  } catch (error) {
    console.error('BLOCK:', error.message);
    process.exitCode = 2;
  }
}
