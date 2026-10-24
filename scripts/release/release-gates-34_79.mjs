import { existsSync, readFileSync } from 'node:fs';

export const evidence = [
  ['auth_rls', 'Autorização e RLS entre duas contas'],
  ['anonymous_jobs', 'Vagas públicas aprovadas para visitante'],
  ['private_data', 'Isolamento de Foco, Regras, Diário e candidaturas'],
  ['moderation', 'Publicação e moderação no Supabase real'],
  ['withdrawal_recovery', 'Retirada com interrupção e recuperação'],
  ['backup_restore', 'Exportação/restauração e rollback testados'],
  ['pwa_update', 'Instalação, offline e atualização PWA em dispositivo'],
  ['push_auth', 'Permissões e envio de Web Push'],
  ['privacy_terms', 'Política de privacidade e termos revisados/publicados'],
  ['operations', 'Suporte, incidentes e plano de reversão definidos'],
];

export function evaluateRelease34_79(record = {}) {
  const checks = evidence.map(([id, description]) => {
    const entry = record[id];
    const pass = entry?.status === 'passed'
      && typeof entry?.evidence === 'string'
      && entry.evidence.trim().length >= 8;
    return { id, description, status: pass ? 'documented' : 'pending' };
  });
  return {
    verdict: 'HUMAN_APPROVAL_REQUIRED',
    readiness: checks.every((check) => check.status === 'documented') ? 'READY_FOR_REVIEW' : 'BLOCKED',
    documented: checks.filter((check) => check.status === 'documented').length,
    total: checks.length,
    checks,
  };
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  const file = 'docs/beta-evidence-34_80.local.json';
  let values = {};
  if (existsSync(file)) {
    try {
      values = JSON.parse(readFileSync(file, 'utf8'));
    } catch {
      console.error('BLOCK: evidências ilegíveis');
      process.exit(2);
    }
  }
  const outcome = evaluateRelease34_79(values);
  outcome.checks.forEach((check) => {
    console.log(`${check.status === 'documented' ? 'EVIDENCE' : 'PENDING'} ${check.id}: ${check.description}`);
  });
  console.log(`READINESS: ${outcome.readiness} (${outcome.documented}/${outcome.total}); ${outcome.verdict}`);
  if (outcome.readiness === 'BLOCKED') process.exitCode = 2;
}
