import test from 'node:test';
import assert from 'node:assert/strict';
import {
  mkdtempSync, mkdirSync, writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  discoverTests, runRegressionSuite34_69,
} from '../scripts/release/regression-suite-34_69.mjs';
import { evaluateCandidate34_70 } from '../scripts/release/beta-decision-34_70.mjs';

const temporaryRoot = () => mkdtempSync(join(tmpdir(), 'nexo-3469-'));

test('no tests fails closed', () => {
  assert.equal(runRegressionSuite34_69({ root: temporaryRoot() }).status, 'BLOCKED_NO_TESTS');
});

test('discovers deterministic tests only', () => {
  const root = temporaryRoot();
  mkdirSync(join(root, 'tests'));
  ['b.test.mjs', 'a.test.mjs', 'notes.txt'].forEach((name) => {
    writeFileSync(join(root, 'tests', name), '');
  });
  assert.deepEqual(discoverTests(root), ['tests/a.test.mjs', 'tests/b.test.mjs']);
});

test('reports test failure without masking it', () => {
  const root = temporaryRoot();
  mkdirSync(join(root, 'tests'));
  writeFileSync(join(root, 'tests', 'broken.test.mjs'), '');
  const result = runRegressionSuite34_69({
    root,
    run: () => ({ status: 1 }),
  });
  assert.equal(result.passed, false);
  assert.equal(result.status, 'FAIL');
});

test('requires full live proof and human review', () => {
  const result = evaluateCandidate34_70({
    testsPassed: true,
    buildPresent: true,
    homologationReport: {
      status: 'BLOCKED_PENDING_HUMAN_APPROVAL',
      synchronization: { partial: false },
      pending: [],
    },
  });
  assert.ok(result.pending.includes('human_review'));
});

test('missing evidence fails closed', () => {
  const result = evaluateCandidate34_70({
    testsPassed: true,
    buildPresent: true,
  });
  assert.ok(result.pending.includes('live_evidence'));
});

test('positive candidate requires explicit human approval', () => {
  const result = evaluateCandidate34_70({
    testsPassed: true,
    buildPresent: true,
    homologationReport: {
      status: 'BLOCKED_PENDING_HUMAN_APPROVAL',
      synchronization: { partial: false },
      pending: [],
    },
    manualApproval: true,
  });
  assert.equal(result.decision, 'ELIGIBLE_FOR_MANUAL_RELEASE');
});
