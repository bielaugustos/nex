import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const path = 'src/components/NexoAccount.jsx';
if (!existsSync(path)) {
  throw new Error('Execute na raiz do NEXO: src/components/NexoAccount.jsx ausente.');
}

const original = readFileSync(path, 'utf8');
if (original.includes('AccountDefinitiveRestore32_4_2')) {
  console.log('Integração 32.4.2 já presente; nenhuma alteração feita.');
  process.exit(0);
}

const anchorImport = "import AccountCloudRestore from './AccountCloudRestore32_3_4.jsx';";
const anchorComponent = '<AccountCloudRestore key={`restore-${session.user.id}`} userId={session.user.id} />';
if (original.split(anchorImport).length !== 2 || original.split(anchorComponent).length !== 2) {
  throw new Error('O arquivo Minha conta diverge da base esperada. Nenhuma alteração foi realizada.');
}

const updated = original
  .replace(
    anchorImport,
    `${anchorImport}\nimport AccountDefinitiveRestore32_4_2 from './AccountDefinitiveRestore32_4_2.jsx';`,
  )
  .replace(
    anchorComponent,
    `${anchorComponent}\n              <AccountDefinitiveRestore32_4_2 key={\`definitive-\${session.user.id}\`} userId={session.user.id} />`,
  );

writeFileSync(`${path}.bak-32_4_2`, original);
writeFileSync(path, updated);
console.log('Integração da recuperação 32.4.2 concluída. Backup:', `${path}.bak-32_4_2`);
