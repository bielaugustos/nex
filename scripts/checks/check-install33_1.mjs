import fs from 'node:fs';

const files = [
  'scripts/release/release-gate32_5_7.mjs',
  'tests/releaseGate32_5_7.test.mjs',
  'tests/safeDiagnostics32_5_6.test.mjs',
  'docs/RELEASE_32_5_7.md',
  'docs/BETA_33_1.md',
  'docs/supabase/007_beta_cohort_33_1.sql',
];
let missing = 0;
for (const file of files) {
  const present = fs.existsSync(file);
  console.log(`${present ? 'OK' : 'MISSING'} ${file}`);
  if (!present) missing += 1;
}
if (missing) {
  console.error(`Faltam ${missing} arquivo(s). Verifique a integração na raiz do projeto.`);
  process.exitCode = 1;
}
