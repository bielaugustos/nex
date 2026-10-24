import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const root = process.cwd();
const manifest = path.join(root, 'scripts-inventory-34_82.local.json');
if (!fs.existsSync(manifest)) throw new Error('Primeiro execute node scripts/maintenance/scripts-inventory-34_82.mjs');

const report = JSON.parse(fs.readFileSync(manifest, 'utf8'));
const candidates = report.items.filter((item) => (
  item.proposal === 'REVIEW_ARCHIVE_ONLY'
  && /^scripts\/install[-_][\w.-]+\.mjs$/.test(item.path)
  && !item.references?.length
));
const tracked = new Set(
  execFileSync('git', ['ls-files', '--', 'scripts'], { encoding: 'utf8' })
    .trim()
    .split('\n')
    .filter(Boolean),
);
const safe = candidates.filter((item) => tracked.has(item.path) && fs.existsSync(item.path));

console.log(`Candidatos históricos rastreados: ${safe.length}.`);
for (const { path: source } of safe) console.log(`  ${source} -> docs/archive/${source}`);

if (!process.argv.includes('--apply')) {
  console.log('DRY RUN: nada alterado. Faça commit/backup e revise a lista. Depois repita com --apply.');
  process.exit(0);
}

if (execFileSync('git', ['status', '--porcelain', '--', 'scripts'], { encoding: 'utf8' }).trim()) {
  throw new Error('scripts/ tem alterações não commitadas: faça commit/backup antes.');
}

for (const { path: source } of safe) {
  const destination = path.join('docs', 'archive', source);
  if (fs.existsSync(destination)) throw new Error(`Destino já existe: ${destination}`);
}
for (const { path: source } of safe) {
  const destination = path.join('docs', 'archive', source);
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.renameSync(source, destination);
}
console.log('Arquivamento concluído. Execute testes e build e revise o diff antes do commit.');
