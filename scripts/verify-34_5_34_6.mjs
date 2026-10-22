import fs from 'node:fs';

const sqlFiles = [
  '007_beta_cohort_33_1.sql',
  '008_beta_private_rls_33_5.sql',
  '009_public_jobs_moderation_33_7.sql',
  '010_moderation_audit_33_9.sql',
  '011_job_reports_33_11.sql',
];
let failed = false;

for (const name of sqlFiles) {
  const found = fs.existsSync(`docs/supabase/${name}`);
  console.log(`${found ? 'PASS' : 'BLOCK'} SQL ${name}: ${found ? 'versionado (NÃO prova aplicação no banco)' : 'ausente'}`);
  if (!found) failed = true;
}

const server = fs.existsSync('server/index.mjs')
  ? fs.readFileSync('server/index.mjs', 'utf8')
  : '';
const checks = {
  'Supabase gate on user routes': server.includes(
    "if (request.url !== '/config' && !request.url.startsWith('/admin/')) {",
  ) && server.includes('const gate = await identifyPushOwner(request);'),
  'legacy cookie not authorized as owner': server.includes('let ownerId = null; // 34.5'),
  'admin routes still check admin token': server.includes('if (!admin) {'),
};

for (const [name, passed] of Object.entries(checks)) {
  console.log(`${passed ? 'PASS' : 'BLOCK'} ${name}`);
  if (!passed) failed = true;
}
console.log('MANUAL: banco de homologação, RLS duas contas, HTTP real, backups, HTTPS, aprovação humana.');
console.log(failed ? 'STATUS: BLOCKED' : 'STATUS: STATIC_CHECKS_PASS — RC1 AINDA NÃO LIBERADA');
process.exitCode = failed ? 2 : 0;
