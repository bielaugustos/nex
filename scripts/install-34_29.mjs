import fs from 'node:fs';

const target = 'src/pages/Jobs.jsx';
if (!fs.existsSync(target)) throw new Error('Abra o terminal na raiz do NEXO.');

const source = fs.readFileSync(target, 'utf8');
if (source.includes('NEXO_34_29_MANAGEMENT')) {
  console.log('34.29 já instalada.');
  process.exit(0);
}

if (!process.argv.includes('--apply')) {
  console.log('Dry-run bloqueado: integração 34.29 ainda não está presente.');
  process.exitCode = 1;
  process.exit();
}

throw new Error('A integração requer revisão manual dos anchors atuais; nenhum arquivo foi alterado.');
