import test from 'node:test';
import assert from 'node:assert/strict';
import {
  mkdtempSync, mkdirSync, rmSync, writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { analyzeBackupContract } from '../scripts/audit/backup-audit-34_77.mjs';
import { inspectPwaBuild } from '../scripts/audit/pwa-audit-34_78.mjs';

const base = "'plan-items' 'diary-entries' 'rules' 'sessions' 'jobs' scopedStorage() getItem(`nexo_${key}`) setItem(`nexo_${key}`)";
const scope = 'nexo:account: NEXO_34_75_SCOPED_PRIVATE_KEYS';

test('detecta ausência do patch de isolamento', () => {
  assert.equal(
    analyzeBackupContract({ backupSource: base, scopeSource: 'nexo:account:' }).status,
    'BLOCKED',
  );
});

test('detecta omissão de chave crítica', () => {
  const result = analyzeBackupContract({
    backupSource: base.replace("'diary-entries'", ''),
    scopeSource: scope,
  });
  assert.ok(result.findings.some((finding) => finding.id === 'missing-backup-keys'));
});

test('nunca recomenda migração automática', () => {
  assert.equal(
    analyzeBackupContract({ backupSource: base, scopeSource: scope }).automaticMigration,
    false,
  );
});

test('detecta falha de build', () => {
  const directory = mkdtempSync(join(tmpdir(), 'nexo-pwa-'));
  try {
    assert.equal(inspectPwaBuild(directory).status, 'BLOCKED');
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test('verifica artefatos e mantém homologação manual', () => {
  const directory = mkdtempSync(join(tmpdir(), 'nexo-pwa-'));
  try {
    mkdirSync(join(directory, 'dist'));
    writeFileSync(join(directory, 'dist/index.html'), '<html/>');
    writeFileSync(join(directory, 'dist/sw.js'), 'precache');
    writeFileSync(
      join(directory, 'dist/manifest.webmanifest'),
      JSON.stringify({ name: 'NEXO', start_url: '/', icons: [{ src: '/logo.png' }] }),
    );
    const result = inspectPwaBuild(directory);
    assert.equal(result.status, 'BUILT_NOT_HOMOLOGATED');
    assert.ok(result.manual.length > 0);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test('manifest inválido bloqueia', () => {
  const directory = mkdtempSync(join(tmpdir(), 'nexo-pwa-'));
  try {
    mkdirSync(join(directory, 'dist'));
    writeFileSync(join(directory, 'dist/index.html'), 'x');
    writeFileSync(join(directory, 'dist/sw.js'), 'precache');
    writeFileSync(join(directory, 'dist/manifest.webmanifest'), 'invalid');
    assert.ok(inspectPwaBuild(directory).errors.includes('manifest-invalid'));
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
