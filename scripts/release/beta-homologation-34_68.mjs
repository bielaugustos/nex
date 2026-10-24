import fs from 'node:fs';
import path from 'node:path';
import { consolidateBetaStatus34_67 } from '../../src/lib/betaConsolidation34_67.mjs';

const evidencePath = 'docs/beta-evidence.local.json';
const reviewPath = 'docs/job-sync-review.local.json';
const outputPath = 'docs/beta-homologation-report.local.json';

function load(file) {
  if (!fs.existsSync(file)) return null;
  const stat = fs.lstatSync(file);
  if (!stat.isFile()) throw new Error(`Arquivo não regular: ${file}`);
  if (stat.size > 100_000) throw new Error(`Arquivo de entrada muito grande: ${file}`);
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

try {
  const evidence = load(evidencePath) || {};
  const review = load(reviewPath);
  const report = consolidateBetaStatus34_67({ syncReview: review, evidence });
  const result = {
    schema: 'nexo-beta-homologation-34.68',
    generatedAt: new Date().toISOString(),
    ...report,
    buildPresent: fs.existsSync(path.join('dist', 'index.html')),
    manualRequirements: [
      'RLS com duas contas e visitante',
      'Publicação e arquivamento reais',
      'Push HTTPS e permissões',
      'Backup e restauração',
      'Revisão humana final',
    ],
  };

  fs.mkdirSync('docs', { recursive: true });
  fs.writeFileSync(outputPath, `${JSON.stringify(result, null, 2)}\n`, { mode: 0o600 });
  console.log(`Relatório local: ${outputPath}`);
  console.log(`Sincronização: ${report.synchronization.status}; pendências: ${report.pending.length}; evidências: ${report.evidence.completed}/${report.evidence.total}`);
  console.log('RELEASE BLOQUEADO: relatório não executa nem comprova homologação real.');
  process.exitCode = 2;
} catch (error) {
  console.error(`BLOCK: ${error.message}`);
  process.exitCode = 2;
}
