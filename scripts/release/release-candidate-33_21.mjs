import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { inspect, summarize } from '../audit/audit-integrated-33_20.mjs';

export function evaluate(root = process.cwd()) {
  const checks = inspect(root);
  const structural = summarize(checks);
  const build = fs.existsSync(path.join(root, 'dist/index.html'));
  return {
    stage: 'NOT_READY_FOR_PUBLIC_RELEASE',
    build,
    structural,
    requiredManualEvidence: [
      'Supabase migrations 007–011 applied and RLS exercised with distinct authenticated accounts',
      'Web Push HTTP requests tested with expired, foreign, revoked, and active tokens',
      'Jobs moderation and reports tested end to end; unauthenticated write denied',
      'Restore drill from persistent database backups completed',
      'HTTPS routing, service worker, privacy disclosures and rollback exercised',
    ],
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const outcome = evaluate();
  console.log('NEXO 33.21 — prontidão do beta (não é autorização de lançamento)');
  console.log(JSON.stringify(outcome, null, 2));
  process.exitCode = outcome.structural.block ? 2 : 1;
}
