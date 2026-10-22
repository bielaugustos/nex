import fs from 'node:fs';
import path from 'node:path';

const target = path.resolve('server/index.mjs');
const apply = process.argv.includes('--apply');

if (!fs.existsSync(target)) {
  console.error('BLOCK: server/index.mjs ausente');
  process.exit(2);
}

const source = fs.readFileSync(target, 'utf8');
const oldOwner = 'const admin = adminAuthorized(request);\n  let ownerId = sessionOwner(request);';
const newOwner = 'const admin = adminAuthorized(request);\n  let ownerId = null; // 34.5: sessão legada não autentica contas Supabase';
const oldGate = "if (!admin && request.url !== '/config') {";
const newGate = "if (request.url !== '/config' && !request.url.startsWith('/admin/')) {";

if (source.includes(newOwner) && source.includes(newGate)) {
  console.log('PASS: correção 34.5 já instalada');
  process.exit(0);
}
if (
  source.split(oldOwner).length !== 2
  || source.split(oldGate).length !== 2
  || !source.includes('const gate = await identifyPushOwner(request);')
) {
  console.error('BLOCK: backend diferente da versão auditada. Não modifiquei o arquivo; revise manualmente.');
  process.exit(2);
}
if (!apply) {
  console.log('PASS dry-run: duas alterações de isolamento prontas; execute com --apply após commit.');
  process.exit(0);
}

const backup = `${target}.before-34_5.bak`;
if (fs.existsSync(backup)) {
  console.error('BLOCK: backup já existe; revise antes de continuar');
  process.exit(2);
}
fs.writeFileSync(backup, source, { mode: 0o600 });
fs.writeFileSync(target, source.replace(oldOwner, newOwner).replace(oldGate, newGate));
console.log(`PASS: backend ajustado. Backup local criado (NÃO commitar): ${backup}`);
