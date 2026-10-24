import test from 'node:test';
import assert from 'node:assert/strict';
import {
  mkdtempSync, mkdirSync, writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  discoverAllTests, runFullRegression34_71,
} from '../scripts/release/full-regression-34_71.mjs';
import { auditPackaging34_72 } from '../scripts/release/release-security-34_72.mjs';

const root = () => mkdtempSync(join(tmpdir(), 'nexo-release-'));

test('detecta arquivos de teste em tests e server', () => {
  const directory = root();
  for (const folder of ['tests', 'server']) {
    mkdirSync(join(directory, folder));
    writeFileSync(join(directory, folder, 'a.test.mjs'), '');
  }
  assert.equal(discoverAllTests(directory).length, 2);
});

test('ignora node_modules aninhados', () => {
  const directory = root();
  mkdirSync(join(directory, 'server/node_modules'), { recursive: true });
  writeFileSync(join(directory, 'server/node_modules/a.test.mjs'), '');
  assert.equal(discoverAllTests(directory).length, 0);
});

test('executa dois grupos separados', () => {
  const directory = root();
  for (const folder of ['tests', 'server']) {
    mkdirSync(join(directory, folder));
    writeFileSync(join(directory, folder, 'a.test.mjs'), '');
  }
  let calls = 0;
  const result = runFullRegression34_71(directory, () => {
    calls += 1;
    return { status: 0 };
  });
  assert.equal(calls, 2);
  assert.equal(result.status, 'PASS');
});

test('falha de um grupo bloqueia release', () => {
  const directory = root();
  for (const folder of ['tests', 'server']) {
    mkdirSync(join(directory, folder));
    writeFileSync(join(directory, folder, 'a.test.mjs'), '');
  }
  const result = runFullRegression34_71(directory, (_command, args) => ({
    status: args[1].startsWith('server') ? 1 : 0,
  }));
  assert.equal(result.status, 'FAIL');
});

test('sem testes bloqueia', () => {
  assert.equal(runFullRegression34_71(root()).status, 'BLOCKED_NO_TESTS');
});

test('detecta .env mas não expõe conteúdo', () => {
  const directory = root();
  mkdirSync(join(directory, 'server'));
  writeFileSync(join(directory, 'server/.env'), 'SECRET_SENTINEL=reallyprivate');
  const result = auditPackaging34_72(directory);
  assert.ok(result.packageRisks.some((risk) => risk.kind === 'SECRET_FILE_PRESENT'));
  assert.doesNotMatch(JSON.stringify(result), /reallyprivate/);
});

test('não reprova .env.example como segredo', () => {
  const directory = root();
  mkdirSync(join(directory, 'server'));
  writeFileSync(join(directory, 'server/.env.example'), 'FAKE=example');
  writeFileSync(join(directory, '.gitignore'), '.env\n');
  assert.ok(!auditPackaging34_72(directory).packageRisks.some(
    (risk) => risk.kind === 'SECRET_FILE_PRESENT',
  ));
});

test('resultado nunca autoriza beta sozinho', () => {
  assert.equal(auditPackaging34_72(root()).releaseReady, false);
});
