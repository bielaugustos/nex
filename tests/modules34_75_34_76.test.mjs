import test from 'node:test';
import assert from 'node:assert/strict';
import {
  mkdtempSync, mkdirSync, writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { auditModuleContracts34_75 } from '../scripts/release/module-contracts-34_75.mjs';
import { cases, reviewEvidence34_76 } from '../scripts/release/module-homologation-34_76.mjs';
import {
  accountScope, scopedStorage,
} from '../src/lib/accountStorage32_3_3.js';

const accountA = '06e3891c-4638-41f6-8567-7e880dcdb8c8';
const accountB = '16e3891c-4638-41f6-8567-7e880dcdb8c8';
const memoryStorage = () => {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
    key: (index) => [...values.keys()][index] ?? null,
    get length() { return values.size; },
  };
};

test('account scope isolates private module keys while sharing onboarding completion', () => {
  const base = memoryStorage();
  for (const key of ['nexo_jobs', 'diary-entries', 'plan-items']) {
    const first = scopedStorage(base, accountA);
    const second = scopedStorage(base, accountB);
    first.setItem(key, 'A');
    second.setItem(key, 'B');
    assert.equal(first.getItem(key), 'A');
    assert.equal(second.getItem(key), 'B');
  }
  scopedStorage(base, accountA).setItem(
    'nexo-focus-onboarding-v1',
    JSON.stringify({ status: 'done' }),
  );
  assert.deepEqual(
    JSON.parse(scopedStorage(base, accountB).getItem('nexo-focus-onboarding-v1')),
    { status: 'done' },
  );
});

test('accountScope blocks invalid IDs', () => {
  assert.throws(() => accountScope('not-a-uuid'));
});

test('guest and authenticated nexo_ keys do not overlap', () => {
  const base = memoryStorage();
  scopedStorage(base, 'guest').setItem('nexo_jobs', 'guest');
  scopedStorage(base, accountA).setItem('nexo_jobs', 'owner');
  assert.equal(scopedStorage(base, accountA).getItem('nexo_jobs'), 'owner');
  assert.equal(scopedStorage(base, 'guest').getItem('nexo_jobs'), 'guest');
});

test('contract audit detects missing project pages', () => {
  const directory = mkdtempSync(join(tmpdir(), 'nexo-3475-'));
  const result = auditModuleContracts34_75(directory);
  assert.ok(result.failed > 0);
});

test('without evidence all scenarios stay pending', () => {
  const result = reviewEvidence34_76({}, { passed: 0, failed: 1 });
  assert.equal(result.pending, cases.length);
  assert.equal(result.approved, false);
});

test('pass without evidence does not count', () => {
  const result = reviewEvidence34_76({ cases: { jobs_rls: { status: 'pass' } } }, { passed: 9, failed: 0 });
  assert.equal(result.documented, 0);
});

test('documented pass is still not approval', () => {
  const result = reviewEvidence34_76({
    cases: { jobs_rls: { status: 'pass', evidence: 'Checked 2 users in staging' } },
  }, { passed: 9, failed: 0 });
  assert.equal(result.documented, 1);
  assert.equal(result.approved, false);
});

test('explicit fail remains release blocker', () => {
  const result = reviewEvidence34_76({
    cases: { jobs_rls: { status: 'fail', evidence: 'Second user could modify post' } },
  }, { passed: 9, failed: 0 });
  assert.equal(result.failed, 1);
});

test('report never includes evidence text or tokens', () => {
  const result = reviewEvidence34_76({
    cases: { jobs_rls: { status: 'pass', evidence: 'secretSuperUserAccessToken-123456' } },
  }, { passed: 9, failed: 0 });
  assert.ok(!JSON.stringify(result).includes('secretSuperUserAccessToken'));
});
