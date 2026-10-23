import { copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const filename = resolve('src/pages/Jobs.jsx');
const dependency = resolve('src/lib/jobWithdrawalService34_51.mjs');
const apply = process.argv.includes('--apply');
if (!existsSync(filename) || !existsSync(dependency)) {
  console.error('BLOQUEADO: arquivos obrigatórios ausentes.');
  process.exit(2);
}

let source = readFileSync(filename, 'utf8');
const marker = '// NEXO_34_51_WITHDRAWAL_SERVICE';
if (source.includes(marker)) {
  console.log('34.51 já aplicada.');
  process.exit(0);
}
if (
  !source.includes('// NEXO_34_47_PUBLICATION_SERVICE')
  || !source.includes('// NEXO_34_49_RECONCILIATION_SERVICE')
  || !source.includes('34.45: removeLocal')
) {
  console.error('BLOQUEADO: verifique 34.45, 34.47 e 34.49 antes da refatoração.');
  process.exit(2);
}

const oldImport = "import { withdrawWithJournal34_35 } from '../lib/withdrawalIntegration34_35.mjs';";
const newImport = `import { withdrawJobBeforeDelete34_51 } from '../lib/jobWithdrawalService34_51.mjs';
${marker}`;
const start = '          const identity = await supabase.auth.getUser();';
const end = '        },\n        removeLocal: async (value) => {';
const position = source.indexOf(start);
const final = source.indexOf(end, position);
if (
  source.split(oldImport).length !== 2
  || position < 0
  || final < 0
  || source.indexOf(start, position + 1) !== -1
) {
  console.error('BLOQUEADO: pontos de integração não reconhecidos.');
  process.exit(2);
}
const fragment = source.slice(position, final);
if (!fragment.includes('withdrawWithJournal34_35({') || !fragment.includes('withdrawOwnedPost34_27(supabase')) {
  console.error('BLOQUEADO: bloco de retirada inesperado.');
  process.exit(2);
}
const replacement = `          return withdrawJobBeforeDelete34_51({
            supabase, storage: window.localStorage, job: { ...job, publicPostId: postId },
          });
`;
source = source.replace(oldImport, newImport);
const nextPosition = source.indexOf(start);
const nextFinal = source.indexOf(end, nextPosition);
if (nextPosition < 0 || nextFinal < 0) throw new Error('Alteração intermediária inesperada.');
source = source.slice(0, nextPosition) + replacement + source.slice(nextFinal);
if (/const remove = async \(job\) => \{\s*if \(!isManualJob\(job\)\) return;\s*setJobs\(/.test(source)) {
  console.error('BLOQUEADO: regressão de exclusão prematura.');
  process.exit(2);
}
if (!apply) {
  console.log('34.51 dry-run OK: substituição da retirada e import, nenhum JSX/CSS alterado.');
  process.exit(0);
}
copyFileSync(filename, `${filename}.bak34_51`);
writeFileSync(filename, source);
console.log('34.51 aplicada. Inspecione git diff; não versione arquivos .bak34_51.');
