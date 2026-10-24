import fs from 'node:fs';

const checks = [
  ['Sincronização supervisionada', fs.existsSync('src/pages/Jobs.jsx')
    && fs.readFileSync('src/pages/Jobs.jsx', 'utf8').includes('NEXO_34_61_SYNC_REVIEW')],
  ['Diagnóstico 34.59', fs.existsSync('src/lib/jobSyncIntegrity34_59.mjs')],
  ['Teste 34.61', fs.existsSync('tests/jobSyncReview34_61.test.mjs')],
  ['Build', fs.existsSync('dist/index.html')],
];
for (const [name, ok] of checks) console.log(`${ok ? 'PASS' : 'BLOCK'} ${name}`);
console.log('PENDÊNCIAS DE BETA: homologar RLS e moderação com duas contas e visitante; Web Push; backup/restauração; HTTPS; teste real de arquivamento/reconciliação.');
console.log('STATUS DO RELEASE: BLOQUEADO sem evidência de homologação real.');
if (checks.some(([, ok]) => !ok)) process.exitCode = 2;
