import fs from 'node:fs';

const required = [
  'src/lib/reconcileLegacy34_23.mjs',
  'src/lib/communityAcceptance34_24.mjs',
  'src/lib/communityVisibility34_18.mjs',
  'tests/release34_23_34_24.test.mjs',
];
let errors = 0;
for (const file of required) {
  const present = fs.existsSync(file);
  console.log(`${present ? 'PASS' : 'BLOCK'} ${file}`);
  if (!present) errors += 1;
}
console.log('Revisão remota e cenários de autenticação em duas contas: exigem homologação. Nenhum registro foi alterado.');
process.exitCode = errors ? 1 : 0;
