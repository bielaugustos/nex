import { existsSync, readFileSync } from 'node:fs';

const file = 'src/pages/Jobs.jsx';
if (!existsSync(file)) {
  console.error('BLOCK Jobs.jsx não encontrado');
  process.exit(2);
}
const source = readFileSync(file, 'utf8');
const rules = [
  ['safe_delete', /deleteOwnedJob34_31\(/.test(source) && !/const remove = async \(job\) => \{\s*if \(!isManualJob\(job\)\) return;\s*setJobs\(/.test(source)],
  ['publication_service', source.includes('NEXO_34_47_PUBLICATION_SERVICE')],
  ['reconciliation_service', source.includes('NEXO_34_49_RECONCILIATION_SERVICE')],
  ['verified_withdrawal', source.includes('NEXO_34_51_WITHDRAWAL_SERVICE')],
  ['recovery_review', source.includes('reviewPendingWithdrawals34_37')],
  ['recovery_completion', source.includes('finalizePendingWithdrawals34_41')],
];
for (const [name, ok] of rules) console.log(`${ok ? 'PASS' : 'BLOCK'} ${name}`);
console.log('MANUAL Supabase: verificar exclusão com duas contas e visitante, e reinício entre confirmação remota e remoção local.');
console.log('MANUAL RC: verificar RLS, Web Push, HTTPS, backups e moderação antes do beta.');
if (rules.some(([, ok]) => !ok)) process.exitCode = 2;
