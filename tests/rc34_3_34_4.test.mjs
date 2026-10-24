import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const base = fileURLToPath(new URL('../', import.meta.url));
const integrationScript = path.join(base, 'scripts/release/rc-integration-34_3.mjs');
const evidenceScript = path.join(base, 'scripts/release/rc-evidence-34_4.mjs');

function fixture(run) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nexo-rc-'));
  try {
    return run(root);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

test('integration audit blocks missing code and migrations', () => fixture((root) => {
  const result = spawnSync(process.execPath, [integrationScript], {
    cwd: root,
    encoding: 'utf8',
  });
  assert.equal(result.status, 2);
  assert.match(result.stdout, /BLOCK migration_source_007/);
}));

test('evidence creation does not overwrite', () => fixture((root) => {
  const first = spawnSync(process.execPath, [evidenceScript, '--init'], {
    cwd: root,
    encoding: 'utf8',
  });
  assert.equal(first.status, 0);
  const second = spawnSync(process.execPath, [evidenceScript, '--init'], {
    cwd: root,
    encoding: 'utf8',
  });
  assert.match(second.stdout, /não sobrescrito/);
}));

test('release evidence remains blocked without RC manifest', () => fixture((root) => {
  spawnSync(process.execPath, [evidenceScript, '--init'], { cwd: root });
  const result = spawnSync(process.execPath, [evidenceScript], {
    cwd: root,
    encoding: 'utf8',
  });
  assert.equal(result.status, 2);
}));

test('release evidence requires all records and cleared manifest blocks', () => fixture((root) => {
  fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
  fs.writeFileSync(
    path.join(root, 'dist/nexo-rc1-manifest.json'),
    JSON.stringify({ blocks: ['007_beta_cohort_33_1.sql'] }),
  );
  spawnSync(process.execPath, [evidenceScript, '--init'], { cwd: root });
  const result = spawnSync(process.execPath, [evidenceScript], {
    cwd: root,
    encoding: 'utf8',
  });
  assert.equal(result.status, 2);
  assert.match(result.stdout, /evidências pendentes/);
}));

test('evidence rejects secret-like references', () => fixture((root) => {
  fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
  fs.writeFileSync(
    path.join(root, 'dist/nexo-rc1-manifest.json'),
    JSON.stringify({ blocks: [] }),
  );
  spawnSync(process.execPath, [evidenceScript, '--init'], { cwd: root });
  const file = path.join(root, 'docs/RC1_EVIDENCE_34_4.json');
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  for (const item of Object.values(data.checks)) {
    item.verified = true;
    item.reference = 'service_role_secret_reference';
  }
  fs.writeFileSync(file, JSON.stringify(data));
  const result = spawnSync(process.execPath, [evidenceScript], {
    cwd: root,
    encoding: 'utf8',
  });
  assert.equal(result.status, 2);
}));
