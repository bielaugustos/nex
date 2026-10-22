#!/usr/bin/env node
// Read-only HTTP authorization probe. Never logs supplied tokens.
const base = process.env.NEXO_PUSH_TEST_URL;
if (!base || !/^https:\/\//.test(base)) {
  console.error('Set NEXO_PUSH_TEST_URL to a staging HTTPS origin');
  process.exit(2);
}

const endpoint = new URL('/api/push/devices', base);
const cases = [
  ['anonymous', null, [401, 403]],
  ['invalid_token', 'invalid.test.token', [401, 403]],
  ['active_account', process.env.NEXO_TEST_ACTIVE_TOKEN, [200]],
  ['revoked_account', process.env.NEXO_TEST_REVOKED_TOKEN, [401, 403]],
];
let failed = 0;
let skipped = 0;

for (const [name, token, allowed] of cases) {
  if (name.includes('account') && !token) {
    console.log(`SKIP ${name}: token not set`);
    skipped += 1;
    continue;
  }
  try {
    const response = await fetch(endpoint, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      redirect: 'manual',
      signal: AbortSignal.timeout(6000),
    });
    const passed = allowed.includes(response.status);
    console.log(`${passed ? 'PASS' : 'FAIL'} ${name}: HTTP ${response.status}`);
    if (!passed) failed += 1;
  } catch (error) {
    console.log(`FAIL ${name}: request failed (${error.name})`);
    failed += 1;
  }
}

console.log(`Results: failures=${failed}; skipped=${skipped}; endpoint=${endpoint.origin}`);
if (failed || skipped) process.exitCode = failed ? 1 : 3;
