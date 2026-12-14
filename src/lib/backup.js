export const MAX_BACKUP_BYTES = 5_000_000;

export const BACKUP_KEYS = [
  'local-reminder-settings',
  'notifications',
  'native-notification-settings',
  'notification-preferences',
  'haptics-settings',
  'rules',
  'rule-events',
  'sessions',
  'jobs',
  'job-categories',
  'job-preferences',
  'saved',
  'sound',
  'gems',
  'gems-xp',
  'gems-achievements-v1',
  'gems-achiev-stats-v1',
  'gems-missions-v1',
  'gems-leaderboard-v1',
  'gems-highscore-v1',
  'focus-environment',
  'focus-timer',
  'focus-cycle',
  'cycle-history',
  'custom-routines',
  'focus-goals',
  'focus-pinned-activities',
  'focus-modes',
  'focus-last-selection',
  'new-focus-presentation',
  'plan-items',
  'pages-v1',
  'plan-capacity',
  'focus-daily-goal',
  'focus-daily-goal-confirmed',
  'planner-summary-hidden',
  'week-hint-seen',
  'links-onboarding-seen',
  'flashcard-decks',
  'flashcards',
  'flashcard-score',
  'flashcard-sessions',
  'diary-entries',
  'period-reviews',
  'professional-profile',
  'job-interests',
  'job-hidden',
  'job-reactions',
  'job-community-tracking-34_99',
  'links',
  'link-collections',
  'links-layout',
  'links-settings',
  'feedback-360',
  'career-plan-card',
  'career-guide',
  'focus-progress-view',
  'diary-calendar-view',
  'rules-flashcards-enabled',
  'rules-last-module',
  'focus-organization-hidden-cards',
  'job-observability-local-v1',
  'nexo-focus-onboarding-v1',
  'rules-onboarding-v1',
  'tasks',
  'books-library',
];

export function buildBackup(store = scopedStorage()) {
  const data = {};
  for (const key of BACKUP_KEYS) {
    const raw = store.getItem(`nexo_${key}`);
    if (raw !== null) {
      try {
        data[key] = JSON.parse(raw);
      } catch {
        throw new Error(`Dados locais inválidos em ${key}. Nenhum backup foi exportado.`);
      }
    }
  }
  const backup = { app: 'nexo', version: 1, exportedAt: new Date().toISOString(), data };
  validateBackup(backup);
  return backup;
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

  if (new TextEncoder().encode(JSON.stringify(backup)).length > MAX_BACKUP_BYTES) {
    throw new Error('Backup muito grande (limite: 5 MB de texto JSON).');
  }

  for (const [key, value] of Object.entries(backup.data)) {
    if (!BACKUP_KEYS.includes(key)) throw new Error(`Chave desconhecida: ${key}`);
    if (['notifications', 'rules', 'rule-events', 'sessions', 'jobs', 'job-categories', 'saved', 'cycle-history', 'custom-routines', 'focus-goals', 'focus-pinned-activities', 'focus-modes', 'plan-items', 'pages-v1', 'diary-entries', 'period-reviews', 'flashcard-decks', 'flashcards', 'flashcard-sessions', 'links', 'link-collections', 'focus-organization-hidden-cards', 'job-observability-local-v1', 'tasks', 'books-library', 'gems-achievements-v1', 'gems-leaderboard-v1'].includes(key) && !Array.isArray(value)) {
      throw new Error(`Formato inválido para ${key}`);
    }
    if (key === 'pages-v1') validateTextPages(value);
    if (key === 'plan-items') validatePlanIdentifiers(value);
    if (['sound', 'focus-timer', 'focus-cycle', 'focus-environment', 'professional-profile', 'job-preferences', 'job-interests', 'job-hidden', 'job-reactions', 'job-community-tracking-34_99', 'links-settings', 'flashcard-score', 'native-notification-settings', 'haptics-settings', 'local-reminder-settings', 'notification-preferences', 'focus-last-selection', 'career-plan-card', 'career-guide', 'nexo-focus-onboarding-v1', 'rules-onboarding-v1', 'gems-achiev-stats-v1', 'gems-missions-v1', 'gems-highscore-v1'].includes(key) && (!value || typeof value !== 'object' || Array.isArray(value))) {
      throw new Error(`Formato inválido para ${key}`);
    }
    if (key === 'feedback-360' && value !== null && (!value || typeof value !== 'object' || Array.isArray(value))) {
      throw new Error(`Formato inválido para ${key}`);
    }
    if (key === 'rules-flashcards-enabled' && typeof value !== 'boolean') {
      throw new Error(`Formato inválido para ${key}`);
    }
    if (key === 'gems' && (!Number.isInteger(value) || value < 0)) {
      throw new Error(`Formato inválido para ${key}`);
    }
    if (key === 'gems-xp' && (!Number.isInteger(value) || value < 0)) {
      throw new Error(`Formato inválido para ${key}`);
    }
    if (key === 'focus-progress-view' && !['tasks', 'duration'].includes(value)) {
      throw new Error(`Formato inválido para ${key}`);
    }
    if (key === 'diary-calendar-view' && !['month', 'week', 'day', 'year'].includes(value)) {
      throw new Error(`Formato inválido para ${key}`);
    }
    if (key === 'rules-last-module' && (typeof value !== 'string' || !value.trim())) {
      throw new Error(`Formato inválido para ${key}`);
    }
    if (key === 'plan-capacity' && !(Number.isFinite(value) && value >= 30 && value <= 720)) {
      throw new Error(`Formato inválido para ${key}`);
    }
    if (key === 'focus-daily-goal' && !(Number.isInteger(value) && value >= 30 && value <= 720)) {
      throw new Error(`Formato inválido para ${key}`);
    }
    if ((key === 'focus-daily-goal-confirmed' || key === 'planner-summary-hidden' || key === 'week-hint-seen' || key === 'links-onboarding-seen') && typeof value !== 'boolean') {
      throw new Error(`Formato inválido para ${key}`);
    }
    if (key === 'links-layout' && !['grade', 'lista'].includes(value)) {
      throw new Error(`Formato inválido para ${key}`);
    }
    if (key === 'new-focus-presentation' && !['modal', 'drawer'].includes(value)) {
      throw new Error(`Formato inválido para ${key}`);
    }
    if (key === 'feedback-360' && value !== null && (!value || typeof value !== 'object' || Array.isArray(value))) {
      throw new Error(`Formato inválido para ${key}`);
    }
    if (key === 'rules-flashcards-enabled' && typeof value !== 'boolean') {
      throw new Error(`Formato inválido para ${key}`);
    }
    if (key === 'focus-progress-view' && !['tasks', 'duration'].includes(value)) {
      throw new Error(`Formato inválido para ${key}`);
    }
    if (key === 'diary-calendar-view' && !['month', 'week', 'day', 'year'].includes(value)) {
      throw new Error(`Formato inválido para ${key}`);
    }
    if (key === 'rules-last-module' && (typeof value !== 'string' || !value.trim())) {
      throw new Error(`Formato inválido para ${key}`);
    }
  }

  return backup.data;
}

// Preserve legacy sparse records and optional fields; reject records that cannot
// be safely identified by consumers. Do not normalize or regenerate IDs on restore.
function validatePlanIdentifiers(items) {
  const ids = new Set();
  for (const item of items) {
    const id = item?.id;
    if (!item || typeof item !== 'object' || Array.isArray(item)
      || !((typeof id === 'string' && id.trim()) || (typeof id === 'number' && Number.isSafeInteger(id)))) {
      throw new Error('Atividade planejada inválida: identificador ausente ou inválido.');
    }
    const key = String(id);
    if (ids.has(key)) throw new Error('Atividades planejadas com identificadores repetidos.');
    ids.add(key);
  }
}

// Compact JSON avoids generating an export that exceeds the file import limit
// merely because of indentation or multibyte Portuguese/emoji content.
export function serializeBackup(backup) {
  validateBackup(backup);
  return JSON.stringify(backup);
}

export function restoreBackup(backup, store = scopedStorage()) {
  const data = validateBackup(backup);
  const entries = Object.entries(data).map(([key, value]) => [`nexo_${key}`, JSON.stringify(value)]);
  const previous = entries.map(([key]) => [key, store.getItem(key)]);
  if (entries.some(([, value]) => typeof value !== 'string')) {
    throw new Error('Backup contém valores não serializáveis.');
  }

  try {
    for (const [key, value] of entries) store.setItem(key, value);
  } catch (error) {
    let rollbackFailed = false;
    for (const [key, value] of previous) {
      try {
        if (value === null) store.removeItem(key);
        else store.setItem(key, value);
      } catch {
        rollbackFailed = true;
      }
    }
    if (rollbackFailed) {
      throw new Error(
        'Falha na importação e na recuperação dos dados anteriores. Não recarregue a página; exporte seus dados antes de continuar.',
        { cause: error },
      );
    }
    throw error;
  }
}


 // Incremental planning is deliberately separate from full backup restoration.
export function previewPlanImport(backup, store = scopedStorage()) {
  const data = validateBackup(backup);
  if (Object.keys(data).length !== 1 || !Array.isArray(data['plan-items'])) {
    throw new Error('Selecione um JSON contendo somente plan-items.');
  }
  const raw = store.getItem('nexo_plan-items');
  const local = raw === null ? [] : JSON.parse(raw);
  if (!Array.isArray(local)) throw new Error('Planejamento local inválido.');
  validatePlanIdentifiers(local);
  const byId = new Map(local.map(item => [String(item.id), item]));
  const additions = [], conflicts = [], reschedules = [];
  let unchanged = 0;
  for (const item of data['plan-items']) {
    const existing = byId.get(String(item.id));
    if (!existing) {
      if (typeof item.title !== 'string' || !item.title.trim() || typeof item.completed !== 'boolean') {
        throw new Error('Nova tarefa inválida: título ou conclusão ausente.');
      }
      additions.push(item);
    } else if (JSON.stringify(existing) === JSON.stringify(item)) unchanged++;
    else {
      conflicts.push(item.id);
      // Only dates of explicitly pending, non-recurring tasks can be changed.
      if (existing.completed === false && item.completed === false && !existing.repeat
        && typeof item.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item.date)
        && Number.isFinite(Date.parse(item.date))
        && new Date(item.date).toISOString().slice(0, 10) === item.date
        && existing.date !== item.date) {
        reschedules.push({ id: String(existing.id), title: existing.title, from: existing.date || '', to: item.date });
      }
    }
  }
  return { raw, additions, conflicts, unchanged, reschedules };
}

export function importPlanItems(backup, preview, store = scopedStorage(), selectedIds = []) {
  const current = previewPlanImport(backup, store);
  if (current.raw !== preview.raw || JSON.stringify(current.additions) !== JSON.stringify(preview.additions)
    || JSON.stringify(current.conflicts) !== JSON.stringify(preview.conflicts)
    || JSON.stringify(current.reschedules) !== JSON.stringify(preview.reschedules)) {
    throw new Error('Planejamento mudou. Revise a importação novamente.');
  }
  const eligible = new Map(current.reschedules.map(change => [change.id, change.to]));
  if (!Array.isArray(selectedIds) || selectedIds.some(id => !eligible.has(id))) {
    throw new Error('Seleção de replanejamento inválida.');
  }
  const selected = new Set(selectedIds);
  if (!current.additions.length && !selected.size) return current;
  const local = (current.raw === null ? [] : JSON.parse(current.raw)).map(item =>
    selected.has(String(item.id)) ? { ...item, date: eligible.get(String(item.id)) } : item);
  restoreBackup({ app: 'nexo', version: 1, data: { 'plan-items': [...local, ...current.additions] } }, store);
  return current;
}


export function clearNexoData(store = scopedStorage()) {
  const keys = [];
  const jobsKey = 'nexo_jobs';
  const rawJobs = store.getItem(jobsKey);
  let communityJobs = [];
  if (rawJobs !== null) {
    try {
      const parsedJobs = JSON.parse(rawJobs);
      if (Array.isArray(parsedJobs)) {
        communityJobs = parsedJobs.filter((job) => job?.source === 'community');
      }
    } catch {
      communityJobs = [];
    }
  }

  for (let index = 0; index < store.length; index += 1) {
    const key = store.key(index);
    if (key?.startsWith('nexo_')) keys.push(key);
  }
  keys.forEach((key) => store.removeItem(key));
  store.setItem(jobsKey, JSON.stringify(communityJobs));
}
import { scopedStorage } from './accountStorage32_3_3.js';
import { validateTextPages } from './textPages.js';
