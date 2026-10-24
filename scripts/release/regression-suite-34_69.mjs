import { spawnSync } from 'node:child_process';
import {
  existsSync, readdirSync,
} from 'node:fs';
import { basename, resolve } from 'node:path';

export function discoverTests(root = process.cwd()) {
  const directory = resolve(root, 'tests');
  return existsSync(directory)
    ? readdirSync(directory)
      .filter((name) => name.endsWith('.test.mjs'))
      .sort()
      .map((name) => `tests/${name}`)
    : [];
}

export function runRegressionSuite34_69({
  root = process.cwd(),
  run = (args) => spawnSync(
    process.execPath,
    args,
    {
      cwd: root,
      encoding: 'utf8',
      maxBuffer: 8 * 1024 * 1024,
    },
  ),
} = {}) {
  const paths = discoverTests(root);
  if (!paths.length) {
    return {
      status: 'BLOCKED_NO_TESTS',
      count: 0,
      passed: false,
      exitCode: 2,
    };
  }
  const result = run(['--test', ...paths]);
  return {
    status: result.error ? 'BLOCKED_EXECUTION_ERROR' : result.status === 0 ? 'PASS' : 'FAIL',
    count: paths.length,
    passed: result.status === 0 && !result.error,
    exitCode: result.status ?? 2,
  };
}

if (
  process.argv[1]
  && resolve(process.argv[1]) === resolve(new URL(import.meta.url).pathname)
) {
  const result = runRegressionSuite34_69();
  console.log(JSON.stringify(result, null, 2));
  console.log('Testes locais não demonstram RLS, autenticação ou integridade da produção.');
  if (!result.passed) process.exitCode = 2;
}
