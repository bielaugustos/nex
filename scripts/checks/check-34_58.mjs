import fs from 'node:fs';

const source = fs.readFileSync('src/pages/Jobs.jsx', 'utf8');
const rules = {
  transitions: source.includes('NEXO_34_57_TRANSITIONS'),
  remoteEdit: source.includes('NEXO_34_55_SAVE_SYNC'),
  safeWithdrawal: source.includes('NEXO_34_51_WITHDRAWAL_SERVICE'),
  pendingPublic: source.includes('publicTransition34_57(job, result'),
  noPrematureDelete: !/const remove = async \(job\) => \{\s*if \(!isManualJob\(job\)\) return;\s*setJobs\(/.test(source),
  build: fs.existsSync('dist/index.html'),
};
for (const [name, ok] of Object.entries(rules)) console.log(ok ? 'PASS' : 'BLOCK', name);
console.log('PENDENTE: RLS, HTTP, publicação/edição/arquivamento real com duas contas, storage e PWA HTTPS.');
if (Object.values(rules).some((value) => !value)) process.exitCode = 2;
