import { copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const target = resolve('src/pages/Jobs.jsx');
const apply = process.argv.includes('--apply');
const marker = '// NEXO_34_49_RECONCILIATION_SERVICE';
if (!existsSync(target)) {
  console.error('BLOQUEADO: Jobs.jsx ausente');
  process.exit(2);
}
let source = readFileSync(target, 'utf8');
if (source.includes(marker)) {
  console.log('34.49 já integrada.');
  process.exit(0);
}
if (
  !source.includes('// NEXO_34_47_PUBLICATION_SERVICE')
  || (!source.includes('// NEXO_34_45_SAFE_DELETE') && !source.includes('// NEXO_34_31_SAFE_DELETE'))
) {
  console.error('BLOQUEADO: pré-requisitos 34.45/34.47 ausentes.');
  process.exit(2);
}
const start = '  const reconcileLegacyJob34_29 = async (job) => {';
const end = '  const reviewPendingWithdrawals34_37 = async () => {';
if (source.split(start).length !== 2 || source.split(end).length !== 2) {
  console.error('BLOQUEADO: âncoras de reconciliação divergentes.');
  process.exit(2);
}
const block = source.slice(source.indexOf(start), source.indexOf(end));
if (!block.includes('previewOwnReconciliation34_27(') || !block.includes('confirmLocalReconciliation34_27(')) {
  console.error('BLOQUEADO: implementação atual não reconhecida.');
  process.exit(2);
}
const replacement = `  const reconcileLegacyJob34_29 = async (job) => {
    try {
      const result = await reconcileOwnedJob34_49(supabase, jobs, job, {
        confirm: async () => window.confirm('Vínculo confirmado no Supabase. Associar a vaga local à publicação existente?'),
        persist: async (updated) => setJobs(updated),
      });
      if (result.status === 'linked') {
        setNotice('Publicação antiga vinculada; não foi criada nova vaga.');
        reloadPublic34_14();
      } else if (result.status === 'unverified') {
        setNotice('Não há vínculo único comprovado para esta vaga. Nenhum anúncio foi criado.');
      }
    } catch (cause) {
      setNotice(cause?.message || 'Não foi possível comprovar o vínculo.');
    }
  };

`;
source = source.replace(block, replacement);
const from = `import {
  withdrawOwnedPost34_27,
  previewOwnReconciliation34_27,
  confirmLocalReconciliation34_27,
} from '../lib/communityManagement34_27.mjs';`;
const to = `import { withdrawOwnedPost34_27 } from '../lib/communityManagement34_27.mjs';
import { reconcileOwnedJob34_49 } from '../lib/jobReconciliationService34_49.mjs';
${marker}`;
if (source.split(from).length !== 2) {
  console.error('BLOQUEADO: import de reconciliação divergente.');
  process.exit(2);
}
source = source.replace(from, to);
if (!existsSync(resolve('src/lib/jobReconciliationService34_49.mjs'))) {
  console.error('BLOQUEADO: serviço não instalado');
  process.exit(2);
}
if (!apply) {
  console.log('34.49 dry-run OK: uma função e um import; nenhum JSX/CSS alterado.');
  process.exit(0);
}
copyFileSync(target, `${target}.bak34_49`);
writeFileSync(target, source);
console.log('34.49 aplicada; revise git diff e não versione .bak34_49.');
