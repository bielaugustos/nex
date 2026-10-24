import { readFileSync, existsSync } from 'node:fs';
import { prioritizeBetaBlockers34_66 } from '../../src/lib/betaBlockers34_66.mjs';

const file = process.argv[2] || 'docs/beta-evidence.local.json';
let evidence = {};

if (existsSync(file)) {
  try {
    evidence = JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    console.error('BLOCK: arquivo de evidências inválido');
    process.exit(2);
  }
}

const result = prioritizeBetaBlockers34_66(evidence);
console.log(`Beta: ${result.status}; evidências documentadas: ${result.completed}/${result.total}`);
for (const blocker of result.blockers) {
  console.log(`${blocker.priority.toUpperCase()} ${blocker.id}`);
}
console.log('NÃO inclui validação real de RLS, rede, Push ou restauração. Revisão humana sempre obrigatória.');
if (result.blockers.length) process.exitCode = 2;
