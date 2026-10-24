import fs from 'node:fs';

const checks = [
  ['quota module', 'src/lib/jobQuota34_19.mjs'],
  ['share integration', 'src/lib/communityShare34_11.mjs'],
  ['community page', 'src/pages/Jobs.jsx'],
  ['migration 013', 'docs/supabase/013_public_job_quota_34_19.sql'],
];
let failed = 0;
for (const [label, file] of checks) {
  const present = fs.existsSync(file);
  console.log(present ? 'PASS' : 'BLOCK', label, present ? '' : 'arquivo ausente');
  if (!present) failed += 1;
}
const share = fs.existsSync('src/lib/communityShare34_11.mjs')
  ? fs.readFileSync('src/lib/communityShare34_11.mjs', 'utf8')
  : '';
if (!share.includes('submitOnce34_19') || !share.includes('classifyPublicationError34_19')) {
  console.log('BLOCK compartilhamento não integrado');
  failed += 1;
}
console.log('MANUAL: aplicar migração 013 em homologação e conferir cota sob RLS com conta real');
console.log('MANUAL: validar publicação existente via publicPostId, sem duplicar a vaga');
console.log('MANUAL: verificar visitante anônimo, autor e outra conta nos filtros Todas/Comunidade');
process.exitCode = failed ? 2 : 0;
