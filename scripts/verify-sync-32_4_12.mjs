import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';

const tests = [
  'src/lib/__tests__/syncQueue32_4_5.test.js',
  'src/lib/__tests__/localSyncCapture32_4_6.test.js',
  'src/lib/__tests__/supervisedQueueProcessor32_4_7.test.js',
  'src/lib/__tests__/queueRecovery32_4_8.test.js',
  'src/lib/__tests__/compareConflict32_4_9.test.js',
  'src/lib/__tests__/resolveConflict32_4_10.test.js',
];

const missing = tests.filter((path) => !existsSync(path));
if (missing.length) {
  console.error('NEXO 32.4.12: testes ausentes. Não é seguro declarar homologação.');
  for (const path of missing) console.error(`- ${path}`);
  process.exit(2);
}

const result = spawnSync(
  process.platform === 'win32' ? 'npx.cmd' : 'npx',
  ['vitest', 'run', ...tests],
  { stdio: 'inherit' },
);
if (result.error) {
  console.error(result.error.message);
  process.exit(2);
}
if (result.status !== 0) process.exit(result.status ?? 1);
console.log('\nTestes locais aprovados. HOMOLOGAÇÃO REMOTA AINDA PENDENTE: use docs/ROTEIRO_32_4_12.md.');
