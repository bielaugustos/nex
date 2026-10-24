import fs from 'node:fs';

const checks = [
  ['journal', 'src/lib/withdrawalRecovery34_33.mjs'],
  ['coordinator', 'src/lib/withdrawalIntegration34_35.mjs'],
  ['review', 'src/lib/withdrawalReview34_37.mjs'],
  ['page', 'src/pages/Jobs.jsx'],
];
let blocked = false;
for (const [name, file] of checks) {
  const present = fs.existsSync(file);
  console.log(`${present ? 'PASS' : 'BLOCK'} ${name}: ${file}`);
  if (!present) blocked = true;
}
if (fs.existsSync('src/pages/Jobs.jsx')) {
  const source = fs.readFileSync('src/pages/Jobs.jsx', 'utf8');
  for (const [name, marker] of [
    ['safe_delete', 'NEXO_34_31_SAFE_DELETE'],
    ['journal', 'NEXO_34_35_WITHDRAWAL_JOURNAL'],
    ['review_action', 'NEXO_34_37_REVIEW'],
  ]) {
    const present = source.includes(marker);
    console.log(`${present ? 'PASS' : 'BLOCK'} ${name}`);
    if (!present) blocked = true;
  }
}
console.log('MANUAL: testar autora, outra conta, visitante, retirada, falha de rede, reabertura e privacidade.');
console.log('MANUAL: verificar RLS, HTTPS e evidências. Auditoria estática não homologa produção.');
if (blocked) process.exitCode = 2;
