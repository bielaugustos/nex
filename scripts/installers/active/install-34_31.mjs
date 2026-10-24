import fs from 'node:fs';

const file = 'src/pages/Jobs.jsx';
if (!fs.existsSync(file)) throw new Error('Execute na raiz NEXO.');
const source = fs.readFileSync(file, 'utf8');
if (source.includes('NEXO_34_31_SAFE_DELETE')) {
  console.log('34.31 já instalada');
  process.exit(0);
}
if (!process.argv.includes('--apply')) {
  console.log('34.31 dry-run bloqueado: integração segura ainda não está presente.');
  process.exitCode = 1;
  process.exit();
}
throw new Error('A estrutura atual exige integração manual; nenhum arquivo foi alterado.');
