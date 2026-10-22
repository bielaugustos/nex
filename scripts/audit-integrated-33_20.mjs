import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export function inspect(root = process.cwd()) {
  const present = (file) => fs.existsSync(path.join(root, file));
  const read = (file) => (present(file) ? fs.readFileSync(path.join(root, file), 'utf8') : '');
  const checks = [];
  const add = (key, status, note) => checks.push({ key, status, note });
  const jobs = read('src/pages/Jobs.jsx') || read('src/components/Jobs.jsx');
  const server = read('server/index.mjs');
  const client = read('src/lib/authenticatedPushClient.js');
  const expected = [
    ['feed_module', 'src/components/PublicJobFeed33_14.jsx'],
    ['owner_module', 'src/components/OwnedPublicJobs33_18.jsx'],
    ['report_module', 'src/components/JobReport33_12.jsx'],
    ['push_gate_module', 'server/supabasePushGate33_2.mjs'],
    ['moderation_sql', 'docs/supabase/009_public_jobs_moderation_33_7.sql'],
    ['audit_sql', 'docs/supabase/010_moderation_audit_33_9.sql'],
    ['reports_sql', 'docs/supabase/011_job_reports_33_11.sql'],
    ['beta_rls_sql', 'docs/supabase/008_beta_private_rls_33_5.sql'],
  ];
  for (const [key, file] of expected) {
    add(key, present(file) ? 'pass' : 'block', `Arquivo ${file}: ${present(file) ? 'presente' : 'ausente'}`);
  }
  add(
    'jobs_feed_wiring',
    jobs.includes('PublicJobFeed33_14') ? 'pass' : 'block',
    'Verificar montagem real do feed público no portal',
  );
  add(
    'jobs_owner_wiring',
    jobs.includes('OwnedPublicJobs33_18') ? 'pass' : 'block',
    'Verificar montagem real da gestão de anúncios no portal',
  );
  add(
    'jobs_report_wiring',
    jobs.includes('JobReport33_12') || read('src/components/PublicJobFeed33_14.jsx').includes('JobReport33_12')
      ? 'pass'
      : 'warn',
    'Verificar integração da denúncia ao anúncio público',
  );
  add(
    'push_server_wiring',
    server.includes('NEXO_33_2_AUTH_GATE') ? 'pass' : 'block',
    'Verificar aplicação do gate Supabase em todas as rotas privadas Push',
  );
  add(
    'push_client_wiring',
    client.includes('NEXO_33_2_AUTH_GATE') ? 'pass' : 'block',
    'Verificar autorização Supabase no cliente Push',
  );
  const sensitiveFiles = [
    'server/.env',
    'server/push.sqlite',
    'server/push.db',
    'server/.nexo-push-data/notifications.sqlite',
    'server/.nexo-push-data/notifications.sqlite-wal',
    'server/.nexo-push-data/notifications.sqlite-shm',
  ];
  add(
    'dangerous_files',
    sensitiveFiles.some(present) ? 'warn' : 'pass',
    'Conferir se env e SQLite estão fora do Git/deploy (não foram lidos)',
  );
  add('sql_applied', 'manual', 'Arquivos SQL presentes não comprovam migração aplicada nem RLS homologada');
  add('live_auth', 'manual', 'Homologar HTTP 401/403 e isolamento entre duas contas na API Push');
  add('live_jobs', 'manual', 'Homologar criação, revisão, denúncia e arquivamento com Supabase real');
  add('release_infra', 'manual', 'Validar TLS, backup restaurado, privacidade e plano de rollback');
  return checks;
}

export function summarize(checks) {
  return Object.fromEntries(
    ['pass', 'warn', 'block', 'manual'].map((key) => [
      key,
      checks.filter((item) => item.status === key).length,
    ]),
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const checks = inspect();
  console.log('NEXO 33.20 — auditoria estrutural de integração (não imprime segredos)');
  for (const item of checks) {
    console.log(`${item.status.toUpperCase()} ${item.key}: ${item.note}`);
  }
  console.log('Resumo:', JSON.stringify(summarize(checks)));
  if (checks.some((item) => item.status === 'block')) process.exitCode = 2;
}
