import { existsSync, readFileSync } from 'node:fs';

const checks = [
  ['34.45 safe local deletion', 'src/pages/Jobs.jsx', 'deleteOwnedJob34_31'],
  ['34.47 shared publication service', 'src/pages/Jobs.jsx', 'NEXO_34_47_PUBLICATION_SERVICE'],
  ['34.49 single reconciliation service', 'src/pages/Jobs.jsx', 'NEXO_34_49_RECONCILIATION_SERVICE'],
  ['existing public feed', 'src/pages/Jobs.jsx', 'fetchApprovedPublicJobs33_14'],
  ['production build', 'dist/index.html', null],
];
let missing = 0;
for (const [label, path, needle] of checks) {
  const ok = existsSync(path) && (!needle || readFileSync(path, 'utf8').includes(needle));
  console.log(`${ok ? 'PASS' : 'BLOCK'} ${label}`);
  if (!ok) missing += 1;
}
console.log('PENDING LIVE: Supabase RLS, anonymous visibility, edits and withdrawal, Push authorization, backup restore, HTTPS.');
console.log(missing ? 'NOT READY — local checks incomplete' : 'LOCAL CHECKS PASS — NOT AUTHORIZED FOR PUBLIC RELEASE');
if (missing) process.exitCode = 2;
