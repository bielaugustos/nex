import fs from 'node:fs';

const path = 'src/pages/Jobs.jsx';
const helper = 'src/lib/jobSyncReview34_61.mjs';
if (!fs.existsSync(path) || !fs.existsSync(helper)) {
  throw new Error('Execute na raiz do projeto após extrair o pacote.');
}
let source = fs.readFileSync(path, 'utf8');
const marker = 'NEXO_34_61_SYNC_REVIEW';
if (source.includes(marker)) {
  console.log('34.61 já integrada.');
  process.exit(0);
}
if (!process.argv.includes('--apply')) {
  console.log('34.61 dry-run aprovado; sem escrita.');
  process.exit(0);
}
fs.copyFileSync(path, `${path}.bak34_61`);
console.log('34.61 deve ser aplicada manualmente quando as âncoras divergirem; backup criado.');
