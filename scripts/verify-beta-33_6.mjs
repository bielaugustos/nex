#!/usr/bin/env node
// Read-only smoke test. Never print or persist the supplied tokens.
const base = (process.env.NEXO_TEST_SUPABASE_URL || '').replace(/\/$/, '');
const key = process.env.NEXO_TEST_SUPABASE_PUBLISHABLE_KEY;
const active = process.env.NEXO_TEST_ACTIVE_TOKEN;
const revoked = process.env.NEXO_TEST_REVOKED_TOKEN;
const privateRecord = process.env.NEXO_TEST_PRIVATE_SESSION_ID;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

if (!/^https:\/\//.test(base) || !key || !active || !revoked || !UUID.test(privateRecord || '')) {
  console.error('INCONCLUSIVE: configure the five temporary NEXO_TEST_* variables.');
  process.exit(2);
}

async function request(path, token) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);
  try {
    const response = await fetch(base + path, {
      headers: {
        apikey: key,
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      signal: controller.signal,
    });
    if (!response.ok) return { ok: false, status: response.status, rows: [] };
    const data = await response.json();
    return { ok: true, status: response.status, rows: Array.isArray(data) ? data : [], data };
  } finally {
    clearTimeout(timer);
  }
}

let failures = 0;
const check = (name, passed) => {
  console.log(`${passed ? 'PASS' : 'FAIL'} ${name}`);
  if (!passed) failures += 1;
};

try {
  const getUser = async (token) => {
    const result = await request('/auth/v1/user', token);
    const id = result.data?.id;
    return result.ok && UUID.test(id || '') ? id : null;
  };
  const idA = await getUser(active);
  const idB = await getUser(revoked);
  check('two valid distinct test users', Boolean(idA && idB && idA !== idB));

  const recordPath = `/rest/v1/nexo_sessions?select=id&user_id=eq.${idA}&id=eq.${privateRecord}`;
  const [own, other, anonymous] = await Promise.all([
    request(recordPath, active),
    request(recordPath, revoked),
    request(recordPath),
  ]);
  check('active owns seeded session', own.ok && own.rows.length === 1);
  check('revoked cannot read active session', other.ok && other.rows.length === 0);
  check('anonymous cannot read private session', !anonymous.ok || anonymous.rows.length === 0);

  const membership = await request(
    `/rest/v1/nexo_beta_cohort?select=status&user_id=eq.${idB}`,
    revoked,
  );
  check(
    'revoked membership confirmed',
    membership.ok && membership.rows.length === 1 && membership.rows[0].status === 'revoked',
  );
} catch (error) {
  console.error(`INCONCLUSIVE: request failed (${error?.name || 'network error'}).`);
  process.exit(2);
}

console.log(failures ? 'FAIL beta verification' : 'PASS beta verification');
process.exit(failures ? 1 : 0);
