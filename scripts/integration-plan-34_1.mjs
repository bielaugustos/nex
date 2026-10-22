import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const COMPONENTS = [
  ['public_feed', 'src/components/PublicJobFeed33_14.jsx', 'PublicJobFeed33_14'],
  ['owned_ads', 'src/components/OwnedPublicJobs33_18.jsx', 'OwnedPublicJobs33_18'],
  ['reports', 'src/components/JobReport33_12.jsx', 'JobReport33_12'],
];
const MIGRATIONS = [
  '007_beta_cohort_33_1.sql',
  '008_beta_private_rls_33_5.sql',
  '009_public_jobs_moderation_33_7.sql',
  '010_moderation_audit_33_9.sql',
  '011_job_reports_33_11.sql',
];

const checkPath = (root, file) => fs.existsSync(path.join(root, file));
const content = (root, file) => (
  checkPath(root, file) ? fs.readFileSync(path.join(root, file), 'utf8') : ''
);

export function planIntegration(root = process.cwd()) {
  const jobs = content(root, 'src/pages/Jobs.jsx') || content(root, 'src/components/Jobs.jsx');
  const feed = content(root, 'src/components/PublicJobFeed33_14.jsx');
  const output = [];

  for (const [id, file, symbol] of COMPONENTS) {
    const exists = checkPath(root, file);
    const wired = id === 'reports'
      ? jobs.includes(symbol) || feed.includes(symbol)
      : jobs.includes(symbol);
    output.push({
      id,
      result: !exists ? 'BLOCK' : wired ? 'PASS' : 'BLOCK',
      guidance: !exists
        ? `Falta ${file}`
        : wired
          ? 'Referência encontrada; confirme renderização e interação no navegador'
          : `Integrar ${symbol} na página de Vagas sem sobrescrever lógica existente`,
    });
  }

  const server = content(root, 'server/index.mjs');
  const push = content(root, 'src/lib/authenticatedPushClient.js');
  output.push({
    id: 'push_server',
    result: server.includes('NEXO_33_2_AUTH_GATE') ? 'REVIEW' : 'BLOCK',
    guidance: 'Inspecionar middleware em todas as rotas privadas e testar HTTP com duas contas',
  });
  output.push({
    id: 'push_client',
    result: push.includes('NEXO_33_2_AUTH_GATE') ? 'REVIEW' : 'BLOCK',
    guidance: 'Inspecionar Authorization nas requisições reais; marcador não prova uso',
  });
  for (const file of MIGRATIONS) {
    output.push({
      id: file,
      result: checkPath(root, `docs/supabase/${file}`) ? 'REVIEW' : 'BLOCK',
      guidance: `${file}: presença não comprova execução; validar em homologação`,
    });
  }
  return output;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const checks = planIntegration();
  console.log('NEXO 34.1 — plano de consolidação, nenhuma alteração aplicada');
  for (const check of checks) {
    console.log(`${check.result} ${check.id}: ${check.guidance}`);
  }
  console.log(
    'Total:',
    checks.reduce((counts, check) => ({
      ...counts,
      [check.result]: (counts[check.result] || 0) + 1,
    }), {}),
  );
  process.exitCode = checks.some((check) => check.result === 'BLOCK') ? 2 : 1;
}
