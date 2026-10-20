import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const appPath = 'src/App.jsx';
const backupPath = 'src/lib/backup.js';

if (!existsSync(appPath) || !existsSync(backupPath)) {
  throw new Error('Execute na raiz do projeto NEXO.');
}

let app = readFileSync(appPath, 'utf8');
let backup = readFileSync(backupPath, 'utf8');
const appBefore = app;
const backupBefore = backup;

if (!app.includes("import NexoNotifications from './components/NexoNotifications.jsx';")) {
  const anchor = "import BottomNav from './components/BottomNav.jsx';";
  if (!app.includes(anchor)) {
    throw new Error('Estrutura de App.jsx desconhecida; nenhuma alteração aplicada.');
  }
  app = app.replace(
    anchor,
    `${anchor}\nimport NexoNotifications from './components/NexoNotifications.jsx';`,
  );
}

if (!app.includes('<NexoNotifications navigate={setTab} />')) {
  const anchor = '<BottomNav tab={tab} setTab={setTab} />';
  if (!app.includes(anchor)) {
    throw new Error('Navegação principal não localizada; nenhuma alteração aplicada.');
  }
  app = app.replace(anchor, `<NexoNotifications navigate={setTab} />\n      ${anchor}`);
}

if (!backup.includes("'notifications'")) {
  const marker = 'export const BACKUP_KEYS = [';
  if (!backup.includes(marker)) {
    throw new Error('Lista de backup desconhecida; nenhuma alteração aplicada.');
  }
  backup = backup.replace(marker, `${marker}\n  'notifications',`);

  const arrayMarker = "'rules', 'rule-events'";
  if (backup.includes(arrayMarker)) {
    backup = backup.replace(arrayMarker, `'notifications', ${arrayMarker}`);
  } else {
    throw new Error('Validação de arrays do backup desconhecida; nenhuma alteração aplicada.');
  }
}

if (app !== appBefore) writeFileSync(appPath, app);
if (backup !== backupBefore) writeFileSync(backupPath, backup);

console.log('Etapa 30.2.1 instalada. Execute npm run verify:beta -- --full.');
