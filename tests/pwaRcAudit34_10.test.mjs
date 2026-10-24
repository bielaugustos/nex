import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { auditDist } from '../scripts/audit/pwa-rc-audit-34_10.mjs';

function fixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nexo-pwa-'));
  fs.mkdirSync(path.join(root, 'dist'));
  return root;
}

test('missing assets block build', () => {
  const root = fixture();
  try {
    assert.ok(auditDist(root).some((check) => check.result === 'BLOCK'));
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('complete basic PWA assets pass', () => {
  const root = fixture();
  try {
    fs.writeFileSync(path.join(root, 'dist/index.html'), 'ok');
    fs.writeFileSync(path.join(root, 'dist/sw.js'), '');
    fs.writeFileSync(
      path.join(root, 'dist/manifest.webmanifest'),
      JSON.stringify({ name: 'NEXO', icons: [{ src: 'icon.png' }] }),
    );
    assert.ok(auditDist(root).every((check) => check.result !== 'BLOCK'));
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('detects accidental secrets in dist', () => {
  const root = fixture();
  try {
    fs.writeFileSync(path.join(root, 'dist/.env'), 'secret');
    assert.ok(auditDist(root).some((check) => (
      check.id === 'no_private_artifacts' && check.result === 'BLOCK'
    )));
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('reports oversized JavaScript as a warning, not a blocker', () => {
  const root = fixture();
  try {
    fs.writeFileSync(path.join(root, 'dist/index.html'), 'ok');
    fs.writeFileSync(path.join(root, 'dist/sw.js'), '');
    fs.writeFileSync(
      path.join(root, 'dist/manifest.webmanifest'),
      JSON.stringify({ short_name: 'NEXO', icons: [{}] }),
    );
    fs.writeFileSync(path.join(root, 'dist/app.js'), Buffer.alloc(501 * 1024));
    const check = auditDist(root).find((item) => item.id === 'largest_js_kib');
    assert.equal(check.result, 'WARN');
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
