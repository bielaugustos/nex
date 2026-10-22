import fs from 'node:fs';

const files = [
  'src/lib/withdrawalRecovery34_33.mjs',
  'src/lib/withdrawalCompletion34_39.mjs',
  'src/lib/communityAudit34_40.mjs',
  'tests/withdrawal34_39_34_40.test.mjs',
];
let valid = true;
for (const file of files) {
  const exists = fs.existsSync(file);
  console.log(`${exists ? 'PASS' : 'BLOCK'} ${file}`);
  if (!exists) valid = false;
}
console.log('MANUAL Supabase: validar RLS com duas contas e usuário anônimo.');
console.log('MANUAL Candidaturas: confirmar histórico privado após arquivamento.');
console.log('MANUAL Web Push/HTTPS/backup: evidências reais ainda obrigatórias.');
if (!valid) process.exitCode = 2;
