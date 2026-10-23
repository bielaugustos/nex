import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

export const pages = ['Focus', 'Habits', 'Diary', 'Jobs'];

export function auditModuleContracts34_75(root = '.') {
  const checks = [];
  for (const name of pages) {
    const file = resolve(root, `src/pages/${name}.jsx`);
    if (!existsSync(file)) {
      checks.push({ id: `${name}.exists`, ok: false, detail: 'Página não encontrada' });
      continue;
    }
    const text = readFileSync(file, 'utf8');
    checks.push({
      id: `${name}.stored`,
      ok: text.includes('useStored('),
      detail: 'Página usa armazenamento existente',
    });
  }

  const hook = resolve(root, 'src/hooks/useStored.js');
  const source = existsSync(hook) ? readFileSync(hook, 'utf8') : '';
  checks.push({
    id: 'storage.scoped',
    ok: source.includes('scopedStorage()'),
    detail: 'Hook utiliza armazenamento com escopo',
  });
  checks.push({
    id: 'storage.health',
    ok: source.includes('readStoredValue') && source.includes('writeStoredValue'),
    detail: 'Hook valida leitura e gravação',
  });

  const scopeFile = resolve(root, 'src/lib/accountStorage32_3_3.js');
  const scoped = existsSync(scopeFile) ? readFileSync(scopeFile, 'utf8') : '';
  checks.push({
    id: 'scope.account',
    ok: scoped.includes('nexo:account:') && scoped.includes('activateStorageScope'),
    detail: 'Escopo por conta disponível',
  });

  return {
    checks,
    passed: checks.filter((check) => check.ok).length,
    failed: checks.filter((check) => !check.ok).length,
    liveEvidence: false,
  };
}

if (
  process.argv[1]
  && resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const result = auditModuleContracts34_75(process.cwd());
  for (const check of result.checks) {
    console.log(`${check.ok ? 'PASS' : 'BLOCK'} ${check.id}: ${check.detail}`);
  }
  console.log('PENDING LIVE: login, logout, troca de conta, recarga, offline e sincronização real em todos os módulos.');
  if (result.failed) process.exitCode = 2;
}
