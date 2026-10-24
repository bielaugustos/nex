import {
  existsSync, mkdirSync, readFileSync, writeFileSync,
} from 'node:fs';
import { resolve } from 'node:path';

export function evaluateCandidate34_70({
  testsPassed,
  buildPresent,
  homologationReport,
  manualApproval = false,
} = {}) {
  const pending = [];
  if (!testsPassed) pending.push('regression_suite');
  if (!buildPresent) pending.push('production_build');
  if (
    homologationReport?.status !== 'BLOCKED_PENDING_HUMAN_APPROVAL'
    && !homologationReport?.status
  ) {
    pending.push('homologation_report');
  }
  if (homologationReport?.synchronization?.partial !== false) pending.push('sync_scope');
  if ((homologationReport?.pending?.length ?? Infinity) !== 0) pending.push('live_evidence');
  if (!manualApproval) pending.push('human_review');

  return {
    candidate: 'NEXO beta RC',
    decision: pending.length ? 'BLOCKED' : 'ELIGIBLE_FOR_MANUAL_RELEASE',
    pending,
  };
}

if (
  process.argv[1]
  && resolve(process.argv[1]) === resolve(new URL(import.meta.url).pathname)
) {
  const reportPath = 'docs/beta-homologation-report.local.json';
  let report = null;
  try {
    if (existsSync(reportPath)) report = JSON.parse(readFileSync(reportPath, 'utf8'));
  } catch {
    console.error('Relatório ilegível.');
    process.exitCode = 2;
  }

  const result = evaluateCandidate34_70({
    testsPassed: process.argv.includes('--tests-passed'),
    buildPresent: existsSync('dist/index.html'),
    homologationReport: report,
    manualApproval: false,
  });
  mkdirSync('docs', { recursive: true });
  writeFileSync('docs/beta-decision.local.json', `${JSON.stringify(result, null, 2)}\n`, {
    mode: 0o600,
  });
  console.log(JSON.stringify(result, null, 2));
  console.log('Não há aprovação automática; testes de duas contas, visitante, RLS e Web Push exigem evidência real.');
  process.exitCode = 2;
}
