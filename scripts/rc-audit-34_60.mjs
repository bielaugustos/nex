import fs from 'node:fs';

const source = fs.existsSync('src/pages/Jobs.jsx')
  ? fs.readFileSync('src/pages/Jobs.jsx', 'utf8')
  : '';
const checks = [
  ['Jobs.jsx presente', Boolean(source)],
  ['Retirada antes de exclusão local', source.includes('withdrawJobBeforeDelete34_51') && source.includes('deleteOwnedJob34_31')],
  ['Edição sincronizada', source.includes('saveJob34_55')],
  ['Transições verificadas', source.includes('publicTransition34_57')],
  ['Auditoria de integridade instalada', fs.existsSync('src/lib/jobSyncIntegrity34_59.mjs')],
  ['Build de produção', fs.existsSync('dist/index.html')],
];
for (const [label, ok] of checks) console.log(`${ok ? 'PASS' : 'BLOCK'} ${label}`);
console.log('\nPENDENTE MANUAL: Testes com 2 contas e visitante, RLS real, moderação, Web Push, backup, HTTPS e PWA.');
console.log('RELEASE: BLOQUEADO ATÉ HOMOLOGAÇÃO REAL — verificações locais não são autorização.');
if (checks.some(([, ok]) => !ok)) process.exitCode = 2;
