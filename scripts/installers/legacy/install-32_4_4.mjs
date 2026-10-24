import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const file = 'src/components/NexoAccount.jsx';
if (!existsSync(file)) throw new Error('Execute este comando na raiz do NEXO.');

const original = readFileSync(file, 'utf8');
if (original.includes('AccountAssistedUpload32_4_4')) {
  console.log('32.4.4 já instalada.');
  process.exit(0);
}

const oldImport = "import AccountIncrementalUpload32_4_3 from './AccountIncrementalUpload32_4_3.jsx';";
const newImport = "import AccountAssistedUpload32_4_4 from './AccountAssistedUpload32_4_4.jsx';";
if (!original.includes(oldImport)) {
  throw new Error('32.4.3 não encontrada em Minha conta; nenhum arquivo alterado.');
}

const usage = /<AccountIncrementalUpload32_4_3\b/g;
const occurrences = [...original.matchAll(usage)].length;
if (occurrences !== 1) throw new Error('Esperado exatamente um painel de envio. Nenhum arquivo alterado.');

const updated = original
  .replace(oldImport, newImport)
  .replace(usage, '<AccountAssistedUpload32_4_4');

writeFileSync(`${file}.bak-32_4_4`, original);
writeFileSync(file, updated);
console.log('32.4.4 integrada. Backup criado.');
