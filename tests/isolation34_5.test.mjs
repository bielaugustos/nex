import test from 'node:test';
import assert from 'node:assert/strict';
import {
  readFileSync,
  mkdtempSync,
  mkdirSync,
  writeFileSync,
  rmSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const installer = fileURLToPath(new URL('../scripts/installers/active/install-34_5.mjs', import.meta.url));
const oldSource = [
  'const admin = adminAuthorized(request);',
  '  let ownerId = sessionOwner(request);',
  "if (!admin && request.url !== '/config') {",
  'const gate = await identifyPushOwner(request);',
].join('\n');

function fixture() {
  const root = mkdtempSync(join(tmpdir(), 'nexo-345-'));
  mkdirSync(join(root, 'server'));
  writeFileSync(join(root, 'server/index.mjs'), oldSource);
  return root;
}

test('dry run does not modify the backend', () => {
  const root = fixture();
  try {
    const result = spawnSync(process.execPath, [installer], { cwd: root, encoding: 'utf8' });
    assert.equal(result.status, 0);
    assert.equal(readFileSync(join(root, 'server/index.mjs'), 'utf8'), oldSource);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('apply forces Supabase for user routes and ignores cookies', () => {
  const root = fixture();
  try {
    const result = spawnSync(process.execPath, [installer, '--apply'], {
      cwd: root,
      encoding: 'utf8',
    });
    assert.equal(result.status, 0, result.stderr);
    const output = readFileSync(join(root, 'server/index.mjs'), 'utf8');
    assert.match(output, /let ownerId = null/);
    assert.match(output, /request\.url !== '\/config' && !request\.url\.startsWith\('\/admin\/'\)/);
    assert.doesNotMatch(output, /if \(!admin && request\.url !== '\/config'\)/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('unexpected backend shape fails closed', () => {
  const root = mkdtempSync(join(tmpdir(), 'nexo-345-'));
  try {
    mkdirSync(join(root, 'server'));
    writeFileSync(join(root, 'server/index.mjs'), '// changed');
    const result = spawnSync(process.execPath, [installer, '--apply'], {
      cwd: root,
      encoding: 'utf8',
    });
    assert.equal(result.status, 2);
    assert.equal(readFileSync(join(root, 'server/index.mjs'), 'utf8'), '// changed');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
