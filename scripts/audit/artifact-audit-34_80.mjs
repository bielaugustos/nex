import { existsSync, readFileSync, readdirSync } from 'node:fs';

const requirements = [
  ['build', 'dist/index.html'],
  ['service_worker', 'dist/sw.js'],
  ['manifest', 'dist/manifest.webmanifest'],
  ['backup_contract', 'src/lib/backup.js'],
  ['account_scope', 'src/lib/accountStorage32_3_3.js'],
];

let failed = false;
for (const [id, file] of requirements) {
  const ok = existsSync(file);
  console.log(`${ok ? 'PASS' : 'BLOCK'} ${id}`);
  if (!ok) failed = true;
}

const ignore = existsSync('.gitignore') ? readFileSync('.gitignore', 'utf8') : '';
for (const token of ['.env', 'node_modules', '*.sqlite']) {
  const ok = ignore.includes(token);
  console.log(`${ok ? 'PASS' : 'REVIEW'} gitignore:${token}`);
  if (!ok) failed = true;
}

const backup = existsSync('src/lib/backup.js')
  ? readFileSync('src/lib/backup.js', 'utf8')
  : '';
for (const token of ['validateBackup', 'restoreBackup', 'rollback']) {
  const ok = backup.includes(token);
  console.log(`${ok ? 'PASS' : 'REVIEW'} backup:${token}`);
  if (!ok) failed = true;
}

if (existsSync('server')) {
  const names = readdirSync('server');
  if (names.includes('.env')) {
    console.log('REVIEW server/.env exists locally: DO NOT package or commit; check git tracking and exposure.');
  }
  if (names.includes('node_modules')) console.log('INFO server/node_modules is local: exclude from distribution.');
}
console.log('NOT VERIFIED: runtime authorization, restore success, hosted HTTPS, published privacy documents.');
if (failed) process.exitCode = 2;
