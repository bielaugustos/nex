import fs from 'node:fs';

const path = 'src/pages/Jobs.jsx';
if (!fs.existsSync(path)) throw new Error('Execute na raiz do projeto NEXO.');

const source = fs.readFileSync(path, 'utf8');
const integrated = source.includes("shareWithIdentity34_21")
  && source.includes("JobQuota34_22");

if (integrated) {
  console.log('34.21-34.22 já integradas.');
  process.exit(0);
}

if (!source.includes("import { shareLocal34_11, unshareLocal34_11 }")) {
  throw new Error('Jobs.jsx divergiu dos anchors seguros; nada aplicado.');
}

if (!process.argv.includes('--apply')) {
  console.log('Dry-run aprovado: identidade persistente e indicador de cota.');
  process.exit(0);
}

throw new Error('A integração deve ser revisada e aplicada pelo instalador da referência; nenhum arquivo foi alterado.');
