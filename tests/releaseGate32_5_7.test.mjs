import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { assessRelease, summarize } from '../scripts/release/release-gate32_5_7.mjs';

const makeTempDir = () => fs.mkdtempSync(path.join(os.tmpdir(), 'nexo-gate-'));

test('bloqueios de backend e beta não podem ser omitidos', () => {
  const directory = makeTempDir();
  try {
    const result = assessRelease(directory);
    assert.equal(summarize(result).block, 3);
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

test('build e teste são detectados sem ler conteúdo', () => {
  const directory = makeTempDir();
  try {
    fs.mkdirSync(path.join(directory, 'dist'));
    fs.writeFileSync(path.join(directory, 'dist/index.html'), 'ok');
    fs.mkdirSync(path.join(directory, 'tests'));
    fs.writeFileSync(path.join(directory, 'tests/safeDiagnostics32_5_6.test.mjs'), 'ok');
    const result = assessRelease(directory);
    assert.equal(result.find((check) => check.id === 'build_output').status, 'pass');
    assert.equal(result.find((check) => check.id === 'diagnostics_test').status, 'pass');
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

test('presença de .env é aviso, sem imprimir valor', () => {
  const directory = makeTempDir();
  try {
    fs.mkdirSync(path.join(directory, 'server'));
    fs.writeFileSync(path.join(directory, 'server/.env'), 'MY_SUPER_PRIVATE_TOKEN=EXAMPLE_123');
    const result = assessRelease(directory);
    assert.equal(result.find((check) => check.id === 'env_present').status, 'warn');
    assert.equal(JSON.stringify(result).includes('EXAMPLE_123'), false);
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});
