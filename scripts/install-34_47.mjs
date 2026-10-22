import { copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const target = resolve('src/pages/Jobs.jsx');
const apply = process.argv.includes('--apply');
const original = readFileSync(target, 'utf8');
const marker = '// NEXO_34_47_PUBLICATION_SERVICE';

if (original.includes(marker)) {
  console.log('34.47 já integrada.');
  process.exit(0);
}

const edits = [
  [
    "import { shareLocal34_11, unshareLocal34_11 } from '../lib/communityShare34_11.mjs';\nimport { shareWithIdentity34_21 } from '../lib/shareWithIdentity34_21.mjs';",
    "import { publishJob34_47, retractJob34_47, archiveJobPublication34_47 } from '../lib/jobPublicationService34_47.mjs';\n" + marker,
  ],
  ["const result = await shareWithIdentity34_21(supabase, job);", "const result = await publishJob34_47(supabase, job);"],
  ["await unshareLocal34_11(supabase, job);", "await retractJob34_47(supabase, job);"],
  [
    "await withdrawOwnedPost34_27(supabase, {\n          postId: job.publicPostId,\n          confirmed: true,\n        });",
    "await archiveJobPublication34_47(supabase, job);",
  ],
];

let next = original;
for (const [before, after] of edits) {
  const count = next.split(before).length - 1;
  if (count !== 1) {
    console.error('BLOQUEADO: âncora ausente/duplicada:', before.slice(0, 65), 'ocorrências', count);
    process.exit(2);
  }
  next = next.replace(before, after);
}

if (
  !next.includes('deleteOwnedJob34_31({')
  || /const remove = async \(job\) => \{\s*if \(!isManualJob\(job\)\) return;\s*setJobs\(/.test(next)
) {
  console.error('BLOQUEADO: exclusão segura ausente ou regressão 34.45.');
  process.exit(2);
}
if (!existsSync(resolve('src/lib/jobPublicationService34_47.mjs'))) {
  console.error('BLOQUEADO: serviço ausente.');
  process.exit(2);
}
if (!apply) {
  console.log('34.47 dry-run OK: quatro mudanças pontuais, sem CSS ou JSX.');
  process.exit(0);
}
copyFileSync(target, `${target}.bak34_47`);
writeFileSync(target, next);
console.log('34.47 aplicada. Revise git diff; não versione .bak34_47.');
