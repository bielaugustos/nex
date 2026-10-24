import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const component = 'src/components/NexoNotifications.jsx';
const backup = 'src/lib/backup.js';

if (!existsSync(component) || !existsSync(backup)) {
  throw new Error('Instale primeiro as etapas 30.2.1 e 30.2.2.');
}

let source = readFileSync(component, 'utf8');
let backupSource = readFileSync(backup, 'utf8');

if (
  !source.includes('export default function NexoNotifications')
  || !source.includes('<NexoNativeSettings />')
) {
  throw new Error('Instale e execute o instalador 30.2.2 antes.');
}

if (!source.includes("import NexoReminderSettings")) {
  source = source.replace(
    "import NexoNativeSettings from './NexoNativeSettings.jsx';",
    "import NexoNativeSettings from './NexoNativeSettings.jsx';\nimport NexoReminderSettings from './NexoReminderSettings.jsx';",
  );
}

if (!source.includes('<NexoReminderSettings onReminders={setStored} />')) {
  source = source.replace(
    '        <NexoNativeSettings />',
    '        <NexoReminderSettings onReminders={setStored} />\n        <NexoNativeSettings />',
  );
}

if (!backupSource.includes("'local-reminder-settings'")) {
  if (!backupSource.includes('export const BACKUP_KEYS = [')) {
    throw new Error('Formato de backup desconhecido.');
  }
  backupSource = backupSource.replace(
    'export const BACKUP_KEYS = [',
    "export const BACKUP_KEYS = [\n  'local-reminder-settings',",
  );
}

writeFileSync(component, source);
writeFileSync(backup, backupSource);
console.log('Etapa 30.2.3 integrada. Execute npm run verify:beta -- --full.');
