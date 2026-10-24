import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const root = process.cwd();
const argumentsList = process.argv.slice(2);
const apply = argumentsList.includes('--apply');
const names = argumentsList.filter((argument) => !argument.startsWith('--'));
if (!fs.existsSync(path.join(root, 'package.json'))) throw new Error('Execute na raiz do projeto.');

const manifest = path.join(root, 'scripts-inventory-34_82.local.json');
if (!fs.existsSync(manifest)) throw new Error('Execute primeiro scripts-inventory-34_82.mjs');
const report = JSON.parse(fs.readFileSync(manifest, 'utf8'));
if (!names.length) throw new Error('Informe nomes exatos de scripts revisados, ex.: install-33_4.mjs');

const selected = names.map((name) => {
  if (path.basename(name) !== name || !/^[a-zA-Z0-9_.-]+\.mjs$/.test(name)) {
    throw new Error('Nome de arquivo inválido.');
  }
  const entry = report.items.find((item) => item.path === `scripts/${name}`);
  if (!entry || entry.proposal !== 'REVIEW_ARCHIVE_ONLY') {
    throw new Error(`Sem autorização de revisão: ${name}`);
  }
  const target = path.join(root, entry.path);
  if (!fs.existsSync(target)) throw new Error(`Arquivo não encontrado: ${name}`);
  if (entry.references?.length) throw new Error(`Há referências: ${name}`);
  return { name, target };
});

const dirty = execFileSync('git', ['status', '--porcelain'], {
  cwd: root,
  encoding: 'utf8',
}).split('\n').filter(Boolean);
if (dirty.some((line) => selected.some((script) => line.includes(`scripts/${script.name}`)))) {
  throw new Error('Script selecionado tem alterações não commitadas. Faça commit antes.');
}

const destination = path.join(root, 'docs', 'archive', 'scripts');
for (const { name, target } of selected) {
  const targetPath = path.join(destination, name);
  if (fs.existsSync(targetPath)) throw new Error(`Destino já existe: ${targetPath}`);
  console.log(`${apply ? 'MOVE' : 'DRY-RUN'} ${path.relative(root, target)} -> ${path.relative(root, targetPath)}`);
}

if (!apply) {
  console.log('Nada foi modificado. Para aplicar, repita com --apply após revisar os nomes.');
  process.exit(0);
}
fs.mkdirSync(destination, { recursive: true });
for (const { name, target } of selected) fs.renameSync(target, path.join(destination, name));
console.log('Arquivamento concluído. Execute testes, build e confira git diff antes de commit.');
