import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

export function discoverAllTests(root = process.cwd()) {
  const found = [];
  for (const base of ['tests', 'server']) {
    const directory = join(root, base);
    if (!existsSync(directory)) continue;
    const visit = (current) => {
      for (const entry of readdirSync(current, { withFileTypes: true })) {
        if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name.startsWith('.')) continue;
        const fullPath = join(current, entry.name);
        if (entry.isDirectory()) visit(fullPath);
        else if (entry.isFile() && entry.name.endsWith('.test.mjs')) found.push(relative(root, fullPath));
      }
    };
    visit(directory);
  }
  return found.sort();
}

export function runFullRegression34_71(root = process.cwd(), runner = spawnSync) {
  const tests = discoverAllTests(root);
  if (!tests.length) return { status: 'BLOCKED_NO_TESTS', fileCount: 0, groups: [], exitCode: 2 };

  const groups = [];
  for (const folder of ['tests', 'server']) {
    const files = tests.filter((file) => file.startsWith(`${folder}/`));
    if (!files.length) continue;
    const result = runner(
      process.execPath,
      ['--test', ...files],
      { cwd: root, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 },
    );
    groups.push({
      group: folder,
      fileCount: files.length,
      passed: result.status === 0 && !result.error,
      exitCode: result.status ?? 2,
      error: result.error?.code ?? null,
    });
  }
  const passed = groups.every((group) => group.passed);
  return {
    status: passed ? 'PASS' : 'FAIL',
    fileCount: tests.length,
    groups,
    exitCode: passed ? 0 : 2,
  };
}

if (
  process.argv[1]
  && resolve(process.argv[1]) === resolve(new URL(import.meta.url).pathname)
) {
  const result = runFullRegression34_71();
  console.log(JSON.stringify(result, null, 2));
  console.log('Testes Node não substituem verificações de RLS ou browser real.');
  process.exitCode = result.exitCode;
}
