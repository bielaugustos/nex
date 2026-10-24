import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const center = 'src/components/NexoNotifications.jsx';
const vite = 'vite.config.js';
const app = 'src/App.jsx';

for (const path of [center, vite, app]) {
  if (!existsSync(path)) throw new Error(`Arquivo não encontrado: ${path}`);
}

let centerSource = readFileSync(center, 'utf8');
if (!centerSource.includes('NexoReminderSettings')) {
  throw new Error('Instale primeiro a Etapa 30.2.3.');
}
if (!centerSource.includes('NexoWebPushSettings')) {
  centerSource = `import NexoWebPushSettings from './NexoWebPushSettings.jsx';\n${centerSource}`;
  const anchor = '          <NexoNativeSettings />';
  if (!centerSource.includes(anchor)) {
    throw new Error('Não foi possível localizar configurações nativas.');
  }
  centerSource = centerSource.replace(
    anchor,
    `${anchor}\n          <NexoWebPushSettings />`,
  );
}

let viteSource = readFileSync(vite, 'utf8');
if (!viteSource.includes("'nexo-push-worker.js'")) {
  if (!viteSource.includes("includeAssets: ['logo.png'],")) {
    throw new Error('vite.config.js incompatível.');
  }
  viteSource = viteSource.replace(
    "includeAssets: ['logo.png'],",
    "includeAssets: ['logo.png', 'nexo-push-worker.js'],\n"
      + "      workbox: { importScripts: ['nexo-push-worker.js'] },",
  );
}

let appSource = readFileSync(app, 'utf8');
if (!appSource.includes('NEXO_PUSH_OPEN')) {
  const marker = '  const Page = pages[tab];';
  if (!appSource.includes(marker)) {
    throw new Error('App.jsx incompatível; atualize a integração manualmente.');
  }
  appSource = appSource.replace(
    marker,
    `  useEffect(() => {
    const handle = (event) => {
      if (event.data?.type !== 'NEXO_PUSH_OPEN') return;
      const target = { focus: 'Foco', habits: 'Regras', journal: 'Notas', career: 'Vagas' }[event.data.category];
      if (target) setTab(target);
    };
    navigator.serviceWorker?.addEventListener('message', handle);
    return () => navigator.serviceWorker?.removeEventListener('message', handle);
  }, []);

${marker}`,
  );
}

writeFileSync(center, centerSource);
writeFileSync(vite, viteSource);
writeFileSync(app, appSource);
console.log(
  '30.2.4 integrado: configure VAPID e backend local. '
  + 'Sem servidor autenticado, Web Push permanece indisponível.',
);
