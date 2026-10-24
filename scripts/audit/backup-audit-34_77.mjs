import fs from 'node:fs';

export function analyzeBackupContract({ backupSource, scopeSource }) {
  const needed = ['plan-items', 'diary-entries', 'rules', 'sessions', 'jobs'];
  const missing = needed.filter((key) => !backupSource.includes(`'${key}'`));
  const findings = [];
  if (missing.length) {
    findings.push({ id: 'missing-backup-keys', severity: 'blocker', detail: missing.join(', ') });
  }
  if (!backupSource.includes('scopedStorage()')) {
    findings.push({ id: 'backup-default-not-scoped', severity: 'blocker' });
  }
  if (!scopeSource.includes('nexo:account:')) {
    findings.push({ id: 'no-account-namespace', severity: 'blocker' });
  }
  if (!scopeSource.includes('NEXO_34_75_SCOPED_PRIVATE_KEYS')) {
    findings.push({ id: '34.75-not-confirmed', severity: 'blocker' });
  }
  const calls = Array.from(
    backupSource.matchAll(/(?:getItem|setItem)\(`nexo_\$\{key\}`\)/g),
  ).length;
  if (calls < 2) findings.push({ id: 'backup-key-lookup-changed', severity: 'review' });
  return {
    status: findings.some((finding) => finding.severity === 'blocker')
      ? 'BLOCKED'
      : 'REVIEW_REQUIRED',
    findings,
    automaticMigration: false,
  };
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  try {
    const result = analyzeBackupContract({
      backupSource: fs.readFileSync('src/lib/backup.js', 'utf8'),
      scopeSource: fs.readFileSync('src/lib/accountStorage32_3_3.js', 'utf8'),
    });
    console.log(JSON.stringify(result, null, 2));
    console.log('PENDENTE MANUAL: exportar/restaurar em contas A/B e guest, sem migração automática.');
    if (result.findings.some((finding) => finding.severity === 'blocker')) process.exitCode = 2;
  } catch (error) {
    console.error(`BLOCK: ${error.message}`);
    process.exitCode = 2;
  }
}
