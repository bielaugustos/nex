import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const file = 'vite.config.js';
if (!existsSync(file)) throw new Error('Execute na raiz do projeto NEXO.');

let config = readFileSync(file, 'utf8');
const marker = '/* NEXO_PUSH_DEV_PROXY_30_2_9 */';
if (!config.includes(marker)) {
  if (!config.includes('defineConfig(')) {
    throw new Error('Formato do Vite não reconhecido.');
  }
  config = config.replace(
    'defineConfig({',
    `defineConfig({\n  ${marker}\n`
      + "  server: { proxy: { '/api/push': { target: 'http://127.0.0.1:8787', changeOrigin: false, rewrite: (path) => path.replace(/^\\/api\\/push/, '') } } },",
  );
  writeFileSync(file, config);
}

console.log(
  'Proxy /api/push instalado. Em produção configure proxy HTTPS same-origin '
    + 'sem expor o token administrativo.',
);
