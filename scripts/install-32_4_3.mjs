import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const path = 'src/components/NexoAccount.jsx';
if (!existsSync(path)) throw new Error('Execute a partir da raiz do projeto NEXO.');

const original = readFileSync(path, 'utf8');
const symbol = 'AccountIncrementalUpload32_4_3';
if (original.includes(symbol)) {
  console.log('Etapa 32.4.3 já integrada.');
  process.exit(0);
}

const anchorImport = "import AccountDefinitiveRestore32_4_2 from './AccountDefinitiveRestore32_4_2.jsx';";
const anchorComponent = '<AccountDefinitiveRestore32_4_2 key={`definitive-${session.user.id}`} userId={session.user.id} />';
if (original.split(anchorImport).length !== 2 || original.split(anchorComponent).length !== 2) {
  throw new Error('Minha conta diverge da base 32.4.2. Nenhum arquivo modificado.');
}

const updated = original
  .replace(
    anchorImport,
    `${anchorImport}\nimport ${symbol} from './${symbol}.jsx';`,
  )
  .replace(
    anchorComponent,
    `${anchorComponent}\n              <${symbol} key={\`upload-\${session.user.id}\`} userId={session.user.id} />`,
  );

writeFileSync(`${path}.bak-32_4_3`, original);
writeFileSync(path, updated);
console.log('32.4.3 instalada; backup criado.');
