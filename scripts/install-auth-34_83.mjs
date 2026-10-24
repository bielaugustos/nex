import { existsSync, readFileSync } from 'node:fs';

const file = 'src/components/NexoAccount.jsx';
if (!existsSync(file)) throw new Error('Execute na raiz do NEXO.');

const source = readFileSync(file, 'utf8');
const marker = '// NEXO_34_83_ACCOUNT_PASSWORD';
if (source.includes(marker)) {
  console.log('34.83 já integrada.');
  process.exit(0);
}

throw new Error(
  'BLOCK: as âncoras da 34.81 não correspondem ao componente atual. '
  + 'Aplique a integração manualmente após revisar src/components/NexoAccount.jsx.',
);
