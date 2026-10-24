#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const read = (file) => {
  try {
    return fs.readFileSync(path.join(root, file), 'utf8');
  } catch {
    return '';
  }
};
const exists = (file) => fs.existsSync(path.join(root, file));
const checks = [];
const add = (name, state, detail) => checks.push({ name, state, detail });

const jobs = read('src/pages/Jobs.jsx') || read('src/components/Jobs.jsx');
for (const [name, pattern] of [
  ['public_feed', /PublicJobFeed33_14/],
  ['owned_ads', /OwnedPublicJobs33_18/],
  ['reports', /JobReport33_12/],
]) {
  add(name, pattern.test(jobs) ? 'PASS' : 'BLOCK', 'Ponto de integração React');
}

const client = read('src/lib/authenticatedPushClient.js');
add(
  'push_client_bearer',
  /getPushBearer33_2/.test(client) && /Authorization:\s*`/.test(client) ? 'PASS' : 'BLOCK',
  'Verificação estática; validar requisição HTTP real',
);

const server = read('server/index.mjs');
add(
  'push_server_gate',
  /identifyPushOwner\(request\)/.test(server) && /gate\.ownerId/.test(server) ? 'PASS' : 'BLOCK',
  'Verificação estática; validar rotas e ownership com duas contas',
);
add(
  'push_local_binding',
  /server\.listen\([^\n]*['"]127\.0\.0\.1['"]/.test(server) ? 'REVIEW' : 'PASS',
  'Se estiver em host/container remoto, revisar binding e proxy',
);
add(
  'push_admin_bypass',
  /if\s*\(!admin\s*&&\s*request\.url\s*!==\s*['"]\/config['"]\)/.test(server)
    ? 'REVIEW'
    : 'PASS',
  'Token administrativo dispensa o gate de usuário; limitar acesso à rede interna',
);

const migrations = [
  '007_beta_cohort_33_1.sql',
  '008_beta_private_rls_33_5.sql',
  '009_public_jobs_moderation_33_7.sql',
  '010_moderation_audit_33_9.sql',
  '011_job_reports_33_11.sql',
];
for (const file of migrations) {
  const found = ['docs/supabase', 'supabase/migrations', 'migrations']
    .some((directory) => exists(`${directory}/${file}`));
  add(
    `migration_source_${file}`,
    found ? 'REVIEW' : 'BLOCK',
    found
      ? 'Arquivo presente; execução no Supabase ainda deve ser comprovada'
      : 'Migração não está no snapshot; recuperar patch original e revisar antes de homologar',
  );
}

const counts = Object.fromEntries(
  ['PASS', 'REVIEW', 'BLOCK'].map((state) => [
    state,
    checks.filter((check) => check.state === state).length,
  ]),
);

for (const check of checks) {
  console.log(`${check.state} ${check.name}: ${check.detail}`);
}
console.log('Resumo:', JSON.stringify(counts));
if (process.argv.includes('--json')) console.log(JSON.stringify({ schema: 1, checks, counts }, null, 2));
if (counts.BLOCK) process.exitCode = 2;
else if (counts.REVIEW) process.exitCode = 1;
