import { IMPORT_CATEGORIES, IMPORT_PREFIX, MAX_CATEGORY_BYTES } from './localAccountImport.js';
import { scopedStorage } from './accountStorage32_3_3.js';

export function inspectRemoteSnapshots(rows, storage, userId) {
  const local = scopedStorage(storage, userId);
  return IMPORT_CATEGORIES.map(({ key, label }) => {
    const row = rows.find((item) => (
      item.storage_key === `${IMPORT_PREFIX}${key}` && item.singleton_id === 'default'
    ));
    const data = row?.data;
    const value = data?.value;
    const raw = local.getItem(`nexo_${key}`);
    const localExists = raw !== null && raw !== '[]';
    const valid = data?.schemaVersion === 1
      && Array.isArray(value)
      && new TextEncoder().encode(JSON.stringify(value)).length <= MAX_CATEGORY_BYTES;
    return {
      key,
      label,
      count: valid ? value.length : 0,
      localExists,
      status: !row ? 'absent' : !valid ? 'invalid' : localExists ? 'conflict' : 'ready',
      value: valid ? value : null,
    };
  });
}

export async function fetchCloudSnapshots({ client, userId, storage }) {
  if (!client || !userId) throw new Error('Entre na conta antes de recuperar dados.');
  const { data: auth, error: authError } = await client.auth.getUser();
  if (authError || auth?.user?.id !== userId) throw new Error('Identidade não confirmada.');
  const keys = IMPORT_CATEGORIES.map(({ key }) => `${IMPORT_PREFIX}${key}`);
  const { data, error } = await client.from('nexo_singletons')
    .select('storage_key,singleton_id,data')
    .eq('user_id', userId)
    .eq('singleton_id', 'default')
    .in('storage_key', keys);
  if (error) throw new Error(`Consulta da nuvem falhou: ${error.message}`);
  return inspectRemoteSnapshots(data || [], storage, userId);
}

export async function restoreSelectedCategories({ client, userId, storage, items, keys }) {
  if (!Array.isArray(keys) || keys.length === 0) throw new Error('Selecione uma categoria.');
  // Refresh the cloud snapshot at confirmation time; previews can become stale.
  const fresh = await fetchCloudSnapshots({ client, userId, storage });
  const selected = new Set(keys);
  if (selected.size !== keys.length) throw new Error('Seleção duplicada.');
  const chosen = fresh.filter((item) => selected.has(item.key));
  if (chosen.length !== selected.size || chosen.some((item) => item.status !== 'ready')) {
    throw new Error('Os dados foram alterados ou existe conflito local. Atualize a prévia.');
  }
  const local = scopedStorage(storage, userId);
  const written = [];
  try {
    for (const item of chosen) {
      const key = `nexo_${item.key}`;
      // Never overwrite nonempty local records, including races after preflight.
      const current = local.getItem(key);
      if (current !== null && current !== '[]') {
        throw new Error(`Dados locais detectados em ${item.label}.`);
      }
      const raw = JSON.stringify(item.value);
      if (new TextEncoder().encode(raw).length > MAX_CATEGORY_BYTES) {
        throw new Error('Categoria excede o limite.');
      }
      local.setItem(key, raw);
      written.push({ key, before: current });
    }
  } catch (error) {
    for (const { key, before } of written.reverse()) {
      if (before === null) local.removeItem(key);
      else local.setItem(key, before);
    }
    throw error;
  }
  return written.length;
}
