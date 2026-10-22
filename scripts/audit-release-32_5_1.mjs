import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const root = process.cwd();
const errors = [];
const warnings = [];
const ok = [];
const exists = (file) => fs.existsSync(path.join(root, file));
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

if (!exists('package.json') || !exists('vite.config.js')) {
  console.error('Execute este script na raiz do NEXO (package.json e vite.config.js).');
  process.exit(2);
}

const packageJson = JSON.parse(read('package.json'));
if (packageJson.scripts?.build) ok.push('Script de build presente');
else errors.push('Script build ausente');

if (exists('src/lib/supabaseClient.js')) ok.push('Cliente Supabase identificado');
else warnings.push('Cliente Supabase não encontrado no caminho esperado');

const viteConfig = read('vite.config.js');
if (viteConfig.includes('VitePWA')) ok.push('Plugin PWA configurado');
else warnings.push('Plugin PWA não identificado');

if (viteConfig.includes('/api/push')) ok.push('Proxy local /api/push encontrado');
else warnings.push('Proxy /api/push não identificado');

const git = spawnSync('git', ['ls-files', '-z'], {
  cwd: root,
  encoding: 'buffer',
});
if (git.status === 0) {
  const tracked = git.stdout.toString('utf8').split('\0').filter(Boolean);
  const suspect = tracked.filter((file) => (
    /(^|\/)\.env($|\.)|\.(pem|p12|pfx|key)$|(^|\/)(notifications\.sqlite|.*\.sqlite3?)$/i
      .test(file)
  ));
  if (suspect.length) {
    errors.push(`Arquivos potencialmente sensíveis rastreados pelo Git: ${suspect.join(', ')}`);
  } else {
    ok.push('Nenhum .env, chave privada ou SQLite rastreado detectado');
  }
} else {
  warnings.push('Git indisponível: arquivos rastreados não auditados');
}

for (const variable of ['VITE_SUPABASE_URL', 'VITE_SUPABASE_PUBLISHABLE_KEY']) {
  if (process.env[variable]) ok.push(`${variable}: definida no ambiente`);
  else warnings.push(`${variable}: ausente do ambiente do auditor (pode existir apenas no deploy)`);
}

const sensitive = Object.keys(process.env)
  .filter((key) => /^VITE_.*(SECRET|PRIVATE|SERVICE_ROLE|ADMIN_TOKEN|VAPID_PRIVATE)/i.test(key));
if (sensitive.length) {
  errors.push(`Variáveis potencialmente secretas expostas via VITE_: ${sensitive.join(', ')}`);
}

if (exists('server/index.mjs')) {
  const server = read('server/index.mjs');
  if (server.includes('NEXO_PUSH_ALLOWED_ORIGIN')) {
    ok.push('Backend verifica origem configurada');
  } else {
    warnings.push('Validação de origem não reconhecida no servidor');
  }
  if (/protótipo local|prot[oó]tipo local/i.test(server)) {
    warnings.push('Servidor ainda se identifica como protótipo local: revisar autenticação antes de exposição pública');
  }
}

console.log('\nNEXO 32.5.1 — Auditoria estática (não imprime valores de variáveis)');
for (const message of ok) console.log(`OK: ${message}`);
for (const message of warnings) console.log(`ATENÇÃO: ${message}`);
for (const message of errors) console.log(`FALHA: ${message}`);
console.log(`\nResumo: ${errors.length} falha(s), ${warnings.length} atenção(ões), ${ok.length} verificação(ões) OK.`);
process.exitCode = errors.length ? 1 : 0;
