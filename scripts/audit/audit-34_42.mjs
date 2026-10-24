import fs from 'node:fs';

const checks = [
  ['34.41 ligada à interface', () => fs.readFileSync('src/pages/Jobs.jsx', 'utf8').includes('NEXO_34_41_FINALIZE')],
  ['módulo de recuperação', () => fs.existsSync('src/lib/withdrawalRecovery34_33.mjs')],
  ['teste de conclusão', () => fs.existsSync('tests/completion34_41.test.mjs')],
  ['build gerada', () => fs.existsSync('dist/index.html')],
];
for (const [name, check] of checks) console.log(`${check() ? 'PASS' : 'REVIEW'} ${name}`);
console.log('MANUAL: RLS real entre contas, publicação/retirada, visitante anônimo, backup e HTTPS permanecem pendentes.');
