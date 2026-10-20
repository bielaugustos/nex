import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const center = 'src/components/NexoNotifications.jsx';
const backup = 'src/lib/backup.js';

for (const file of [center, backup]) {
  if (!existsSync(file)) {
    throw new Error(`Arquivo ausente: ${file}. Instale até a Etapa 30.2.4 primeiro.`);
  }
}

let source = readFileSync(center, 'utf8');
if (!source.includes('NexoWebPushSettings')) {
  throw new Error('É necessário ter instalado a Etapa 30.2.4.');
}
if (!source.includes('NexoNotificationPreferences')) {
  source = `import NexoNotificationPreferences from './NexoNotificationPreferences.jsx';\n`
    + `import { canDisplayNativeNotice, NOTIFICATION_PREFERENCES_KEY } from '../lib/notificationPreferences.js';\n`
    + source;
  source = source.replace(
    "  const [nativeSettings] = useStored('native-notification-settings', { enabled: false });",
    "  const [nativeSettings] = useStored('native-notification-settings', { enabled: false });\n"
      + "  const [notificationPreferences] = useStored(NOTIFICATION_PREFERENCES_KEY, {});",
  );
  source = source.replace(
    '!item.dismissed && nativeEnabled)',
    '!item.dismissed && nativeEnabled && canDisplayNativeNotice(notificationPreferences, item.category))',
  );
  source = source.replace(
    '[items, nativeEnabled, navigate]',
    '[items, nativeEnabled, navigate, notificationPreferences]',
  );
  source = source.replace(
    '          <NexoWebPushSettings />',
    '          <NexoNotificationPreferences />\n          <NexoWebPushSettings />',
  );
}

writeFileSync(center, source);

let backupSource = readFileSync(backup, 'utf8');
if (!backupSource.includes("'notification-preferences'")) {
  backupSource = backupSource.replace(
    "'native-notification-settings'",
    "'native-notification-settings', 'notification-preferences'",
  );
}
writeFileSync(backup, backupSource);
console.log(
  'Etapa 30.2.5 instalada: preferências locais e filtro para avisos nativos. '
  + 'Web Push remoto permanece dependente de autenticação e gestão no servidor.',
);
