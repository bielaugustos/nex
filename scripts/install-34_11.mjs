import crypto from 'node:crypto';
import fs from 'node:fs';

const file = 'src/pages/Jobs.jsx';
const apply = process.argv.includes('--apply');
if (!fs.existsSync(file)) throw new Error('Execute na raiz do NEXO.');

const original = fs.readFileSync(file, 'utf8');
let code = original;
const oldImport = "import OwnedPublicJobs33_18 from '../components/OwnedPublicJobs33_18.jsx';";
const newImport = [
  "import MySharedJobs34_11 from '../components/MySharedJobs34_11.jsx';",
  "import { shareLocal34_11, unshareLocal34_11 } from '../lib/communityShare34_11.mjs';",
  "import { supabase } from '../lib/supabaseClient.js';",
].join('\n');

if (!code.includes('MySharedJobs34_11')) {
  if (!code.includes(oldImport)) throw new Error('Import do gerenciador antigo não encontrado: revisão manual necessária.');
  code = code.replace(oldImport, newImport);
  code = code.replace('<OwnedPublicJobs33_18 />', '<MySharedJobs34_11 />');
}

const begin = '  const share = (job) => {';
const end = '  const archive = (job) => {';
if (!code.includes('const share = async (job) => {')) {
  const start = code.indexOf(begin);
  const last = code.indexOf(end, start);
  if (start < 0 || last < 0) {
    throw new Error('Fluxo de compartilhamento alterado no checkout. Nenhuma alteração aplicada.');
  }
  const method = `  const share = async (job) => {
    const publishing = !job.communityVisible;
    if (!window.confirm(publishing ? \`Compartilhar "\${job.title}" no mural público?\` : \`Retirar "\${job.title}" do mural público?\`)) return;
    try {
      if (publishing) {
        const result = await shareLocal34_11(supabase, job);
        const updated = {
          ...setCommunityVisibility(job, result.visibility === 'published'),
          publicPostId: result.id,
          communityPublishState: result.visibility === 'published' ? 'published' : 'pending',
        };
        updateJob(updated, result.visibility === 'published'
          ? 'Vaga publicada no mural.'
          : 'Vaga enviada para análise. Continua salva localmente.');
        recordJobEvent(JOB_EVENT_TYPES.PUBLISHED, job);
      } else {
        await unshareLocal34_11(supabase, job);
        updateJob(
          { ...setCommunityVisibility(job, false), communityPublishState: 'archived' },
          'Anúncio retirado do mural.',
        );
        recordJobEvent(JOB_EVENT_TYPES.UNSHARED, job);
      }
      setExpanded(null);
    } catch (cause) {
      setNotice(cause?.message || 'Não foi possível atualizar a publicação.');
    }
  };

`;
  code = code.slice(0, start) + method + code.slice(last);
}

if (code === original) {
  console.log('34.11 já instalada.');
  process.exit(0);
}
if (!code.includes('MySharedJobs34_11') || !code.includes('shareLocal34_11')) {
  throw new Error('Instalação incompleta.');
}
if (!apply) {
  console.log('Prévia aprovada; execute com --apply.');
  process.exit(0);
}

const backup = `${file}.bak-34_11-${crypto.createHash('sha256').update(original).digest('hex').slice(0, 8)}`;
fs.copyFileSync(file, backup);
fs.writeFileSync(file, code);
console.log(`Atualizado ${file}; backup local: ${backup}`);
