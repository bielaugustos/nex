import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { inspect, summarize } from '../scripts/audit/audit-integrated-33_20.mjs';
import { evaluate } from '../scripts/release/release-candidate-33_21.mjs';

function sandbox(fn) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nexo-audit-'));
  try {
    return fn(root);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

function create(root, file, content = '') {
  const target = path.join(root, file);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, content);
}

test('missing integration files are blockers', () => sandbox((root) => {
  const result = inspect(root);
  assert.equal(result.find((item) => item.key === 'feed_module').status, 'block');
  assert.ok(summarize(result).block > 0);
}));

test('files alone never approve release', () => sandbox((root) => {
  create(root, 'dist/index.html', 'ok');
  const result = evaluate(root);
  assert.equal(result.stage, 'NOT_READY_FOR_PUBLIC_RELEASE');
  assert.equal(result.build, true);
}));

test('wiring must be present in the portal page', () => sandbox((root) => {
  create(root, 'src/components/PublicJobFeed33_14.jsx', 'export default function X(){}');
  assert.equal(inspect(root).find((item) => item.key === 'jobs_feed_wiring').status, 'block');
}));

test('sensitive file contents are not included in audit output', () => sandbox((root) => {
  create(root, 'server/.env', 'VERY_SECRET_PASSWORD=hidden');
  const text = JSON.stringify(inspect(root));
  assert.equal(text.includes('VERY_SECRET_PASSWORD'), false);
  assert.equal(inspect(root).find((item) => item.key === 'dangerous_files').status, 'warn');
}));

test('manual requirements remain after structural integration', () => sandbox((root) => {
  assert.ok(inspect(root).some((item) => item.status === 'manual'));
  assert.equal(evaluate(root).requiredManualEvidence.length, 5);
}));

test('current repository uses src/pages/Jobs.jsx wiring', () => sandbox((root) => {
  create(root, 'src/pages/Jobs.jsx', 'PublicJobFeed33_14 OwnedPublicJobs33_18 JobReport33_12');
  create(root, 'src/components/PublicJobFeed33_14.jsx');
  create(root, 'src/components/OwnedPublicJobs33_18.jsx');
  create(root, 'src/components/JobReport33_12.jsx');
  assert.equal(inspect(root).find((item) => item.key === 'jobs_feed_wiring').status, 'pass');
  assert.equal(inspect(root).find((item) => item.key === 'jobs_owner_wiring').status, 'pass');
}));
