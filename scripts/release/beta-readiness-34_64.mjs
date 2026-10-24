import fs from 'node:fs';
import { assessBetaEvidence34_64 } from '../../src/lib/betaEvidenceGate34_64.mjs';

let evidence = {};
const file = process.argv
  .find((argument) => argument.startsWith('--evidence='))
  ?.split('=')
  .slice(1)
  .join('=');
if (file) {
  try {
    evidence = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    console.error('BLOCK: evidências inválidas ou inacessíveis');
    process.exit(2);
  }
}
const report = assessBetaEvidence34_64(evidence);
console.log(`Beta: ${report.status} (${report.completed}/${report.total} itens documentados).`);
for (const row of report.checks) {
  console.log(`${row.status === 'evidenced' ? 'EVIDENCE' : 'PENDING'} ${row.id}`);
}
console.log('Este script não autentica evidências nem libera produção; revisão humana e testes reais são obrigatórios.');
if (report.status === 'BLOCKED') process.exitCode = 2;
