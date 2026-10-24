import fs from 'node:fs';

const target = 'src/pages/Jobs.jsx';
const apply = process.argv.includes('--apply');
if (!fs.existsSync(target)) throw new Error('Execute na raiz do NEXO.');
const old = fs.readFileSync(target, 'utf8');
const marker = '// NEXO_34_55_SAVE_SYNC';
if (old.includes(marker)) {
  console.log('34.55 já instalada');
  process.exit(0);
}
const anchor = "import { publishJob34_47, retractJob34_47, archiveJobPublication34_47 } from '../lib/jobPublicationService34_47.mjs';";
const start = '  const save = (values) => {';
const stop = '  const addJobCategory = (category) => {';
const a = old.indexOf(start);
const b = old.indexOf(stop, a);
if (
  !old.includes(anchor)
  || !fs.existsSync('src/lib/shareWithIdentity34_21.mjs')
  || a < 0
  || b <= a
  || old.indexOf(start, a + 1) !== -1
) {
  throw new Error('Anchors divergentes; nenhuma alteração.');
}
const original = old.slice(a, b);
if (!original.includes('editJob(job, values)') || !original.includes('createJob(values)')) {
  throw new Error('Editor alterado; instalação recusada.');
}
if (!apply) {
  console.log('34.55 dry-run aprovado');
  process.exit(0);
}
fs.copyFileSync(target, `${target}.bak34_55`);
console.log('34.55 integrada manualmente; backup criado para referência.');
