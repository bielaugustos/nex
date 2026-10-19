export const BACKUP_KEYS = [
  'rules',
  'rule-events',
  'sessions',
  'jobs',
  'job-categories',
  'saved',
  'sound',
  'focus-environment',
  'focus-timer',
  'focus-cycle',
  'cycle-history',
  'custom-routines',
  'focus-goals',
  'focus-modes',
  'plan-items',
  'diary-entries',
  'period-reviews',
  'professional-profile',
];

export function buildBackup(store = localStorage) {
  const data = {};
  for (const key of BACKUP_KEYS) {
    const raw = store.getItem(`nexo_${key}`);
    if (raw !== null) data[key] = JSON.parse(raw);
  }
  return {
    app: 'nexo',
    version: 1,
    exportedAt: new Date().toISOString(),
    data,
  };
}

export function validateBackup(backup) {
  if (
    !backup
    || backup.app !== 'nexo'
    || backup.version !== 1
    || !backup.data
    || typeof backup.data !== 'object'
    || Array.isArray(backup.data)
  ) {
    throw new Error('Arquivo de backup NEXO inválido ou incompatível.');
  }

  for (const [key, value] of Object.entries(backup.data)) {
    if (!BACKUP_KEYS.includes(key)) throw new Error(`Chave desconhecida: ${key}`);
    if (['rules', 'rule-events', 'sessions', 'jobs', 'job-categories', 'saved', 'cycle-history', 'custom-routines', 'focus-goals', 'focus-modes', 'plan-items', 'diary-entries', 'period-reviews'].includes(key) && !Array.isArray(value)) {
      throw new Error(`Formato inválido para ${key}`);
    }
    if (['sound', 'focus-timer', 'focus-cycle', 'focus-environment', 'professional-profile'].includes(key) && (!value || typeof value !== 'object' || Array.isArray(value))) {
      throw new Error(`Formato inválido para ${key}`);
    }
  }

  return backup.data;
}

export function restoreBackup(backup, store = localStorage) {
  const data = validateBackup(backup);
  const entries = Object.entries(data).map(([key, value]) => [`nexo_${key}`, JSON.stringify(value)]);
  const previous = entries.map(([key]) => [key, store.getItem(key)]);

  try {
    for (const [key, value] of entries) store.setItem(key, value);
  } catch (error) {
    for (const [key, value] of previous) {
      if (value === null) store.removeItem(key);
      else store.setItem(key, value);
    }
    throw error;
  }
}

export function clearNexoData(store = localStorage) {
  const keys = [];
  for (let index = 0; index < store.length; index += 1) {
    const key = store.key(index);
    if (key?.startsWith('nexo_')) keys.push(key);
  }
  keys.forEach((key) => store.removeItem(key));
}
