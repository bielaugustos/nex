import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const componentPath = 'src/components/NexoNotifications.jsx';
const backupPath = 'src/lib/backup.js';

if (!existsSync(componentPath) || !existsSync(backupPath)) {
  throw new Error('Aplique primeiro a Etapa 30.2.1 e execute este instalador na raiz do NEXO.');
}

let component = readFileSync(componentPath, 'utf8');
let backup = readFileSync(backupPath, 'utf8');

if (!component.includes("import NexoNativeSettings from './NexoNativeSettings.jsx';")) {
  const anchor = "import '../styles/nexoNotifications.css';";
  if (!component.includes(anchor)) {
    throw new Error('Componente de notificações incompatível; nenhuma alteração aplicada.');
  }
  component = component.replace(
    anchor,
    `${anchor}\nimport NexoNativeSettings from './NexoNativeSettings.jsx';\nimport { normalizeNativeSettings, notifyNative } from '../lib/nativeNotifications.js';`,
  );
}

if (!component.includes("useStored('native-notification-settings'")) {
  const anchor = "  const [stored, setStored] = useStored('notifications', []);";
  if (!component.includes(anchor)) {
    throw new Error('Lista local de notificações não encontrada; nenhuma alteração aplicada.');
  }
  component = component.replace(
    anchor,
    `${anchor}\n  const [nativeSettings] = useStored('native-notification-settings', { enabled: false });\n  const nativeEnabled = normalizeNativeSettings(nativeSettings).enabled;`,
  );
}

if (!component.includes('const seenNativeIds = React.useRef')) {
  const anchor = '  const count = unreadNotifications(items);';
  if (!component.includes(anchor)) {
    throw new Error('Contador de notificações não encontrado; nenhuma alteração aplicada.');
  }
  component = component.replace(anchor, `${anchor}
  const seenNativeIds = React.useRef(null);
  React.useEffect(() => {
    const currentIds = new Set(items.map((item) => item.id));
    if (seenNativeIds.current === null) {
      seenNativeIds.current = currentIds;
      return;
    }
    for (const item of items) {
      if (!seenNativeIds.current.has(item.id) && !item.read && !item.dismissed && nativeEnabled) {
        notifyNative(item, (target) => navigate(TARGETS[target.category] || 'Foco'));
      }
    }
    seenNativeIds.current = currentIds;
  }, [items, nativeEnabled, navigate]);`);
}

if (!component.includes('<NexoNativeSettings />')) {
  const anchor = '          <footer>';
  if (!component.includes(anchor)) {
    throw new Error('Rodapé da central não encontrado; nenhuma alteração aplicada.');
  }
  component = component.replace(anchor, '          <NexoNativeSettings />\n' + anchor);
}

if (!backup.includes("'native-notification-settings'")) {
  const marker = 'export const BACKUP_KEYS = [';
  if (!backup.includes(marker)) {
    throw new Error('Modelo de backup desconhecido; nenhuma alteração aplicada.');
  }
  backup = backup.replace(marker, `${marker}\n  'native-notification-settings',`);
}

writeFileSync(componentPath, component);
writeFileSync(backupPath, backup);
console.log('NEXO Notifications 30.2.2 integrado. Execute npm run verify:beta -- --full.');
