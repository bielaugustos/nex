import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';

const root = process.cwd();
const errors = [];
const check = (condition, message) => { if (!condition) errors.push(message); };
const read = (path) => readFileSync(join(root, path), 'utf8');
const pkg = JSON.parse(read('package.json'));
const lock = JSON.parse(read('package-lock.json'));

check(pkg.version === lock.version && pkg.version === lock.packages[''].version, 'Versões divergentes entre package.json e lockfile');
check(/^\d+\.\d+\.\d+-beta\.\d+$/.test(pkg.version), 'Versão beta não identificada');

for (const file of [
  'src/pages/Focus.jsx',
  'src/pages/Habits.jsx',
  'src/pages/Diary.jsx',
  'src/pages/Jobs.jsx',
  'src/App.jsx',
  'src/store/NexoContext.jsx',
  'src/lib/backup.js',
  'vite.config.js',
  'public/logo.svg',
  'public/nexo-push-worker.js',
]) {
  check(existsSync(join(root, file)), `Arquivo obrigatório ausente: ${file}`);
}

const app = read('src/App.jsx');
for (const page of ['Foco', 'Regras', 'Notas', 'Vagas']) {
  check(app.includes(`${page}:`), `Rota/tela não identificada: ${page}`);
}

const backup = read('src/lib/backup.js');
for (const key of [
  'rules',
  'sessions',
  'jobs',
  'diary-entries',
  'professional-profile',
  'job-preferences',
  'job-interests',
  'job-hidden',
  'notifications',
  'native-notification-settings',
  'local-reminder-settings',
  'notification-preferences',
  'focus-timer',
]) {
  check(backup.includes(`'${key}'`), `Chave crítica ausente do backup: ${key}`);
}

const vite = read('vite.config.js');
check(vite.includes('VitePWA(') && vite.includes('manifest:'), 'Configuração PWA não encontrada');
check(vite.includes('/api/push') && vite.includes('127.0.0.1:8787'), 'Proxy Web Push não encontrado');

const tests = (dir) => readdirSync(dir, { withFileTypes: true }).reduce((count, entry) => {
  const path = join(dir, entry.name);
  return count + (entry.isDirectory()
    ? tests(path)
    : /\.test\.js$/.test(entry.name) ? 1 : 0);
}, 0);
const testCount = tests(join(root, 'src'));
check(testCount >= 30, `Cobertura de testes inesperadamente reduzida: ${testCount} arquivos`);

if (errors.length) {
  console.error(`BETA BLOQUEADA:\n${errors.map((error) => ` - ${error}`).join('\n')}`);
  process.exit(1);
}

console.log(`Pré-auditoria beta OK — ${pkg.version}, 4 telas, ${testCount} arquivos de testes, chaves de backup e PWA.`);
console.log('Executando verificação estática…');
execFileSync(process.execPath, ['scripts/checks/verify-27-7.mjs'], { cwd: root, stdio: 'inherit' });

if (process.argv.includes('--full')) {
  console.log('Executando testes e build…');
  execFileSync('npm', ['exec', '--', 'vitest', 'run'], { cwd: root, stdio: 'inherit' });
  execFileSync('npm', ['run', 'build'], { cwd: root, stdio: 'inherit' });
  check(existsSync(join(root, 'dist/index.html')), 'Build não gerou dist/index.html');
  if (errors.length) {
    console.error(errors.join('\n'));
    process.exit(1);
  }
  console.log('Validação automatizada beta completa. Ainda é necessário teste manual no navegador.');
} else {
  console.log('Para validar testes e build: npm run verify:beta -- --full');
}
