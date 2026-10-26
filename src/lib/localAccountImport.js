import { scopedStorage, accountScope } from './accountStorage32_3_3.js';

// Etapa 32.2.3: importacao explicita, sem modificacao dos dados locais.
// O formato { value, importedAt, schemaVersion } cabe na coluna jsonb `data`.
export const IMPORT_CATEGORIES = Object.freeze([
  { key: 'sessions', label: 'Sessoes de foco' },
  { key: 'rules', label: 'Regras' },
  { key: 'diary-entries', label: 'Notas' },
  { key: 'plan-items', label: 'Planejamento' },
  { key: 'custom-routines', label: 'Rotinas personalizadas' },
  { key: 'cycle-history', label: 'Historico de ciclos' },
  { key: 'private-jobs', label: 'Vagas criadas por mim (inclui compartilhadas)' },
]);

export const IMPORT_PREFIX = 'account-import-v1:';
export const MAX_CATEGORY_BYTES = 350_000;

function categoryPayload(account, key) {
  const raw = account.getItem(`nexo_${key === 'private-jobs' ? 'jobs' : key}`);
  if (raw === null) return null;
  const parsed = JSON.parse(raw);
  if (!Array.isArray(parsed)) throw new Error('Formato local inesperado');
  if (key !== 'private-jobs') return parsed;
  return parsed.filter((job) => job && typeof job === 'object'
    && job.source !== 'community'
    && job.communityVisible !== true
    && !(job.publicPostId && !['withdrawn', 'archived'].includes(job.communityPublishState)));
}

export function getImportPreview(storage, userId) {
  const account = scopedStorage(storage, accountScope(userId));
  return IMPORT_CATEGORIES.map(({ key, label }) => {
    try {
      const value = categoryPayload(account, key);
      if (value === null) return { key, label, available: false, count: 0, bytes: 0 };
      const bytes = new TextEncoder().encode(JSON.stringify(value)).length;
      return {
        key,
        label,
        available: true,
        count: value.length,
        bytes,
        oversized: bytes > MAX_CATEGORY_BYTES,
      };
    } catch {
      return { key, label, available: false, count: 0, bytes: 0, error: 'Nao foi possivel validar os dados locais' };
    }
  });
}

export function prepareImport(storage, selectedKeys, userId) {
  const account = scopedStorage(storage, accountScope(userId));
  if (!Array.isArray(selectedKeys) || selectedKeys.length === 0) throw new Error('Selecione ao menos uma categoria.');
  const keys = new Set(IMPORT_CATEGORIES.map((category) => category.key));
  return selectedKeys.map((key) => {
    if (!keys.has(key)) throw new Error('Categoria nao autorizada.');
    const value = categoryPayload(account, key);
    if (value === null) throw new Error(`Sem dados locais em ${key}.`);
    const bytes = new TextEncoder().encode(JSON.stringify(value)).length;
    if (bytes > MAX_CATEGORY_BYTES) throw new Error(`Categoria ${key} excede o limite de 350 KB. Exporte um backup antes.`);
    return { key, data: { schemaVersion: 1, importedAt: new Date().toISOString(), value } };
  });
}

export async function importToAccount({ client, userId, storage, selectedKeys }) {
  if (!client || !userId) throw new Error('Entre em sua conta antes de importar.');
  accountScope(userId);
  const pending = prepareImport(storage, selectedKeys, userId);
  const { data: { user }, error: authError } = await client.auth.getUser();
  if (authError || !user || user.id !== userId) throw new Error('Sessao nao confirmada. Entre novamente.');
  const results = [];
  for (const item of pending) {
    const { data: checked, error: sessionError } = await client.auth.getUser();
    if (sessionError || checked?.user?.id !== userId) throw new Error('Sessao alterada durante a importacao.');
    const storageKey = `${IMPORT_PREFIX}${item.key}`;
    // Nao sobrescrever uma importacao anterior: dados da nuvem podem ter mudado.
    const { data: existing, error: readError } = await client.from('nexo_singletons')
      .select('storage_key').eq('user_id', userId).eq('storage_key', storageKey)
      .eq('singleton_id', 'default').maybeSingle();
    if (readError) throw new Error(`Falha ao verificar ${item.key}: ${readError.message}`);
    if (existing) {
      results.push({ key: item.key, status: 'exists' });
      continue;
    }
    const { data: checkedBeforeInsert, error: beforeInsertError } = await client.auth.getUser();
    if (beforeInsertError || checkedBeforeInsert?.user?.id !== userId) {
      throw new Error('Sessao alterada durante a importacao.');
    }
    const { error } = await client.from('nexo_singletons').insert({
      user_id: userId, storage_key: storageKey, singleton_id: 'default', data: item.data,
    });
    if (error?.code === '23505') {
      results.push({ key: item.key, status: 'exists' });
      continue;
    }
    if (error) throw new Error(`Falha ao importar ${item.key}: ${error.message}`);
    results.push({ key: item.key, status: 'imported' });
  }
  return results;
}
