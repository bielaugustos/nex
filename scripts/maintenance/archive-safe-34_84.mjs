import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const manifest = 'scripts-inventory-34_84.local.json';
if (!fs.existsSync(manifest)) {
  throw new Error('Execute primeiro: node scripts/maintenance/scripts-inventory-34_84.mjs');
}

const report = JSON.parse(fs.readFileSync(manifest, 'utf8'));
if (report.schema !== 2) throw new Error('Inventário incompatível.');

const tracked = new Set(
  execFileSync('git', ['ls-files', '--', 'scripts'], { encoding: 'utf8' })
    .split('\n')
    .filter(Boolean),
);
const candidates = report.items.filter((item) => (
  item.proposal === 'REVIEW_ARCHIVE'
  && !item.runtimeReferences.length
  && item.tracked
  && tracked.has(item.path)
  && /^scripts\/install[-_][\w.-]+\.(mjs|cjs|js)$/.test(item.path)
  && fs.existsSync(item.path)
));

console.log(`Instaladores candidatos: ${candidates.length}`);
for (const item of candidates) {
  console.log(
    `  ${item.path} -> docs/archive/${item.path}`
    + (item.documentationReferences.length ? ' (citado em documentação)' : ''),
  );
}

if (!process.argv.includes('--apply')) {
  console.log('DRY RUN: nada foi movido. Revise os candidatos antes do --apply.');
  process.exit(0);
}
if (!process.argv.includes('--confirm-reviewed')) {
  throw new Error('Para mover, execute --apply --confirm-reviewed após revisar a lista.');
}
if (execFileSync('git', ['status', '--porcelain', '--', 'scripts'], { encoding: 'utf8' }).trim()) {
  throw new Error('Existem alterações não commitadas em scripts/. Faça commit/backup antes de mover.');
}

for (const item of candidates) {
  const destination = path.join('docs', 'archive', item.path);
  if (fs.existsSync(destination)) throw new Error(`Destino já existe: ${destination}`);
}
for (const item of candidates) {
  const destination = path.join('docs', 'archive', item.path);
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.renameSync(item.path, destination);
}
console.log(`Movidos ${candidates.length} scripts. Revise o diff, testes e build.`);
