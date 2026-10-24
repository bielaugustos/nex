#!/usr/bin/env node
import { pathToFileURL } from 'node:url';

export function allowedBase(raw) {
  try {
    const url = new URL(raw);
    const loopback = ['127.0.0.1', 'localhost', '::1', '[::1]'];
    return (
      (url.protocol === 'https:' || (url.protocol === 'http:' && loopback.includes(url.hostname)))
      && !url.username
      && !url.password
      && !url.search
      && !url.hash
    );
  } catch {
    return false;
  }
}

export async function checkOwnership({
  base,
  tokenA,
  tokenB,
  tokenAdmin,
  fetchImpl = fetch,
}) {
  if (!allowedBase(base)) throw new Error('Base exige HTTPS ou loopback HTTP');
  if (![tokenA, tokenB, tokenAdmin].every((value) => (
    typeof value === 'string' && value.trim().length > 0
  ))) {
    throw new Error('Credenciais de homologação incompletas');
  }

  const root = base.replace(/\/$/, '');
  async function get(route, token) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    try {
      return await fetchImpl(`${root}${route}`, {
        method: 'GET',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        signal: controller.signal,
        redirect: 'manual',
      });
    } finally {
      clearTimeout(timeout);
    }
  }

  const denied = async (route, token) => [401, 403].includes((await get(route, token)).status);
  if (!(await denied('/devices'))) throw new Error('FAIL: rota comum anônima');
  if (!(await denied('/devices', tokenAdmin))) throw new Error('FAIL: token admin na rota comum');
  if (!(await denied('/admin/devices', tokenA))) throw new Error('FAIL: usuário na rota admin');

  const [accountA, accountB, admin] = await Promise.all([
    get('/devices', tokenA),
    get('/devices', tokenB),
    get('/admin/devices', tokenAdmin),
  ]);
  if ([accountA.status, accountB.status, admin.status].some((status) => status !== 200)) {
    throw new Error('FAIL: status de autorização da conta/admin');
  }

  const parse = async (response) => {
    const data = await response.json();
    if (!Array.isArray(data.devices)) throw new Error('FAIL: formato de dispositivos');
    return data.devices;
  };
  const [rowsA, rowsB, adminRows] = await Promise.all([
    parse(accountA),
    parse(accountB),
    parse(admin),
  ]);
  const ids = (rows) => rows
    .map((row) => row?.deviceId)
    .filter((value) => typeof value === 'string' && value.length > 0);
  const idsA = ids(rowsA);
  const idsB = ids(rowsB);

  if (!idsA.length || !idsB.length) {
    throw new Error('INCONCLUSIVE: cadastre 1 dispositivo de teste em cada conta');
  }
  if (idsA.length !== rowsA.length || idsB.length !== rowsB.length) {
    throw new Error('FAIL: identificador ausente');
  }
  if (new Set(idsA).size !== idsA.length || new Set(idsB).size !== idsB.length) {
    throw new Error('FAIL: identificador repetido');
  }
  if (idsA.some((id) => idsB.includes(id))) {
    throw new Error('FAIL: duas contas receberam mesmo dispositivo');
  }
  if (rowsA.some((row) => Object.hasOwn(row, 'ownerId'))
    || rowsB.some((row) => Object.hasOwn(row, 'ownerId'))) {
    throw new Error('FAIL: dados internos expostos');
  }

  const lookup = new Map(
    adminRows
      .filter((row) => typeof row?.deviceId === 'string')
      .map((row) => [row.deviceId, row.ownerId]),
  );
  if ([...idsA, ...idsB].some((id) => !lookup.has(id))) {
    throw new Error('INCONCLUSIVE: inventário administrativo inconsistente');
  }
  const ownersA = new Set(idsA.map((id) => lookup.get(id)));
  const ownersB = new Set(idsB.map((id) => lookup.get(id)));
  if (ownersA.size !== 1 || ownersB.size !== 1 || [...ownersA][0] === [...ownersB][0]) {
    throw new Error('FAIL: propriedade dos dispositivos');
  }
  return {
    status: 'READ_ONLY_CHECK_PASSED',
    accounts: 2,
    devicesA: idsA.length,
    devicesB: idsB.length,
    notes: 'Não cobre PUT/PATCH/DELETE nem revogação HTTP',
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = {
    base: process.env.NEXO_PUSH_BASE_URL,
    tokenA: process.env.NEXO_TEST_ACTIVE_TOKEN,
    tokenB: process.env.NEXO_TEST_OTHER_TOKEN,
    tokenAdmin: process.env.NEXO_TEST_ADMIN_TOKEN,
  };
  try {
    console.log(JSON.stringify(await checkOwnership(args), null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 2;
  }
}
