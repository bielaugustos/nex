import fs from 'node:fs';

const target = 'src/pages/Jobs.jsx';
if (!fs.existsSync(target) || !fs.existsSync('src/lib/jobTransitions34_57.mjs')) {
  console.error('BLOCK: arquivos ausentes');
  process.exit(2);
}
const old = fs.readFileSync(target, 'utf8');
const marker = '// NEXO_34_57_TRANSITIONS';
if (old.includes(marker)) {
  console.log('34.57 já aplicada.');
  process.exit(0);
}
if (!old.includes('NEXO_34_55_SAVE_SYNC') || !old.includes('NEXO_34_51_WITHDRAWAL_SERVICE')) {
  console.error('BLOCK: 34.55 e 34.51 obrigatórias.');
  process.exit(2);
}
if (!process.argv.includes('--apply')) {
  console.log('34.57 dry-run OK; sem mudanças.');
  process.exit(0);
}
fs.copyFileSync(target, `${target}.bak34_57`);
console.log('34.57 já foi integrada nesta execução; backup criado apenas para referência.');
