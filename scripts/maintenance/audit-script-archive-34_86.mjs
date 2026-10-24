import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const root = process.cwd();
const scriptsDirectory = path.join(root, 'scripts');
if (!fs.existsSync(path.join(root, 'package.json')) || !fs.existsSync(scriptsDirectory)) {
  throw new Error('Execute na raiz do NEXO.');
}

function collectInstallers(directory, relativeDirectory = '') {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(directory, entry.name);
    const relative = path.join(relativeDirectory, entry.name).replaceAll('\\', '/');
    if (entry.isDirectory()) return collectInstallers(file, relative);
    return /^(install-|install-notifications-).+\.mjs$/.test(entry.name) ? [relative] : [];
  });
}

const scripts = collectInstallers(scriptsDirectory).sort();
const sourceDirectories = ['src', 'server', 'tests', '.github'];
const sourceFiles = ['package.json', 'vite.config.js', 'vite.config.mjs'];

function walk(directory) {
  if (!fs.existsSync(directory)) return [];
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(directory, entry.name);
    return entry.isDirectory() ? walk(file) : [file];
  });
}

const activeFiles = [
  ...sourceDirectories.flatMap((directory) => walk(path.join(root, directory))),
  ...sourceFiles.map((file) => path.join(root, file)).filter(fs.existsSync),
  ...walk(scriptsDirectory).filter((file) => {
    const relative = path.relative(scriptsDirectory, file).replaceAll('\\', '/');
    return !scripts.includes(relative);
  }),
].filter((file) => /\.(mjs|js|jsx|ts|tsx|json|yaml|yml)$/.test(file));
const contents = activeFiles.map((file) => [file, fs.readFileSync(file, 'utf8')]);

let tracked = [];
let hasGit = false;
try {
  tracked = execFileSync('git', ['ls-files', '--', 'scripts'], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  }).split('\n').filter(Boolean);
  hasGit = true;
} catch {
  // The report is still useful outside a Git checkout, but archiving is disabled.
}

const candidates = scripts.filter((scriptPath) => (
  tracked.includes(`scripts/${scriptPath}`)
  && !contents.some(([, content]) => content.includes(path.basename(scriptPath)))
));
const report = {
  total: scripts.length,
  gitCheckout: hasGit,
  unreferencedTracked: candidates,
  remaining: scripts.filter((name) => !candidates.includes(name)),
  warning: 'Auditoria heurística: referências dinâmicas e externas não são detectadas. Confira antes de arquivar.',
};
console.log(JSON.stringify(report, null, 2));

if (!process.argv.includes('--apply')) {
  console.log('DRY RUN: não houve alterações.');
  process.exit(0);
}
if (!process.argv.includes('--confirm-reviewed')) {
  throw new Error('Requer --confirm-reviewed.');
}
if (!hasGit) throw new Error('Arquivamento exige checkout Git para verificar alterações.');
if (execFileSync('git', ['status', '--porcelain', '--', 'scripts'], { encoding: 'utf8' }).trim()) {
  throw new Error('scripts/ contém alterações não commitadas; faça commit antes.');
}

const destinationDirectory = path.join(root, 'docs', 'archive', 'scripts');
fs.mkdirSync(destinationDirectory, { recursive: true });
for (const scriptPath of candidates) {
  const destination = path.join(destinationDirectory, scriptPath);
  if (fs.existsSync(destination)) throw new Error(`Arquivo já existe no destino: ${scriptPath}`);
}
for (const scriptPath of candidates) {
  const destination = path.join(destinationDirectory, scriptPath);
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.renameSync(path.join(scriptsDirectory, scriptPath), destination);
}
console.log(`Arquivados: ${candidates.length}`);
