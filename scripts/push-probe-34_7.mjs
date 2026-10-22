#!/usr/bin/env node
import { pathToFileURL } from 'node:url';

export function safeBase(raw) {
  const url = new URL(raw);
  if (
    url.username
    || url.password
    || url.search
    || url.hash
    || url.pathname !== '/'
  ) {
    throw new Error('Base URL must contain only origin');
  }
  const localHosts = ['localhost', '127.0.0.1', '::1', '[::1]'];
  if (url.protocol !== 'https:' && !(url.protocol === 'http:' && localHosts.includes(url.hostname))) {
    throw new Error('HTTPS required outside loopback');
  }
  return url.origin;
}

export async function probe({
  base,
  activeToken,
  otherToken,
  revokedToken,
  adminToken,
  fetchImpl = fetch,
}) {
  const origin = safeBase(base);
  const timeoutMs = 8000;

  async function get(route, bearer) {
    const headers = { Accept: 'application/json' };
    if (bearer) headers.Authorization = `Bearer ${bearer}`;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const result = await fetchImpl(`${origin}${route}`, {
        method: 'GET',
        headers,
        signal: controller.signal,
        redirect: 'manual',
      });
      return {
        status: result.status,
        location: result.headers?.get?.('location') || null,
      };
    } finally {
      clearTimeout(timeout);
    }
  }

  const checks = [];
  async function check(name, callback) {
    try {
      const passed = await callback();
      checks.push({ name, result: passed ? 'PASS' : 'BLOCK' });
    } catch {
      checks.push({ name, result: 'BLOCK' });
    }
  }

  await check('anonymous_user_endpoint_denied', async () => (
    [401, 403].includes((await get('/devices')).status)
  ));
  await check('invalid_token_denied', async () => (
    [401, 403].includes((await get('/devices', 'invalid-token-34-7')).status)
  ));
  await check('anonymous_admin_denied', async () => (
    [401, 403].includes((await get('/admin/devices')).status)
  ));
  if (activeToken) {
    await check('active_user_devices', async () => (await get('/devices', activeToken)).status === 200);
  }
  if (otherToken) {
    await check('second_user_devices', async () => (await get('/devices', otherToken)).status === 200);
  }
  if (revokedToken) {
    await check('revoked_user_denied', async () => (
      [401, 403].includes((await get('/devices', revokedToken)).status)
    ));
  }
  if (adminToken) {
    await check('admin_token_cannot_access_user_devices', async () => (
      [401, 403].includes((await get('/devices', adminToken)).status)
    ));
    await check('admin_token_admin_route', async () => (
      (await get('/admin/devices', adminToken)).status === 200
    ));
  }

  const credentials = { activeToken, otherToken, revokedToken, adminToken };
  const prerequisites = Object.keys(credentials).filter((key) => !credentials[key]);
  return {
    checks,
    prerequisites,
    complete: prerequisites.length === 0 && checks.every((check) => check.result === 'PASS'),
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const variables = {
    base: process.env.NEXO_PUSH_BASE_URL,
    activeToken: process.env.NEXO_TEST_ACTIVE_TOKEN,
    otherToken: process.env.NEXO_TEST_OTHER_TOKEN,
    revokedToken: process.env.NEXO_TEST_REVOKED_TOKEN,
    adminToken: process.env.NEXO_TEST_ADMIN_TOKEN,
  };
  if (!variables.base) {
    console.error('BLOCK NEXO_PUSH_BASE_URL ausente');
    process.exit(2);
  }
  try {
    const result = await probe(variables);
    for (const check of result.checks) console.log(check.result, check.name);
    console.log('MISSING_TEST_CREDENTIALS', result.prerequisites.join(',') || 'none');
    console.log('STATUS', result.complete ? 'PASS' : 'NOT_HOMOLOGATED');
    if (!result.complete) process.exitCode = 2;
  } catch {
    console.error('BLOCK: URL inválida ou backend indisponível (detalhes omitidos).');
    process.exitCode = 2;
  }
}
