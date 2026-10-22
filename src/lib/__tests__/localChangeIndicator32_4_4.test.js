import { describe, expect, it } from 'vitest';
import {
  changedSinceChecked,
  inspectLocal,
  scopedCategoryKey,
} from '../localChangeIndicator32_4_4.mjs';

const ACCOUNT_A = '11111111-1111-4111-8111-111111111111';
const ACCOUNT_B = '22222222-2222-4222-8222-222222222222';

function makeStorage() {
  const values = new Map();
  return {
    values,
    getItem: (key) => (values.has(key) ? values.get(key) : null),
  };
}

describe('localChangeIndicator32_4_4', () => {
  it('uses different scoped keys for different accounts', () => {
    expect(scopedCategoryKey(ACCOUNT_A, 'notes')).not.toBe(scopedCategoryKey(ACCOUNT_B, 'notes'));
  });

  it('rejects unknown categories', () => {
    expect(() => scopedCategoryKey(ACCOUNT_A, 'jobs')).toThrow();
  });

  it('starts a new account as empty', () => {
    expect(inspectLocal(makeStorage(), ACCOUNT_A, 'notes').count).toBe(0);
  });

  it('does not mix changes across accounts', () => {
    const storage = makeStorage();
    const prior = inspectLocal(storage, ACCOUNT_B, 'notes');
    storage.values.set(scopedCategoryKey(ACCOUNT_A, 'notes'), JSON.stringify([{ id: 'x' }]));
    expect(inspectLocal(storage, ACCOUNT_A, 'notes').count).toBe(1);
    expect(changedSinceChecked(inspectLocal(storage, ACCOUNT_B, 'notes'), prior.fingerprint)).toBe(false);
  });

  it('detects content changes with the same length', () => {
    const storage = makeStorage();
    const before = inspectLocal(storage, ACCOUNT_A, 'notes');
    storage.values.set(scopedCategoryKey(ACCOUNT_A, 'notes'), JSON.stringify([{ id: 'y' }]));
    expect(changedSinceChecked(inspectLocal(storage, ACCOUNT_A, 'notes'), before.fingerprint)).toBe(true);
  });

  it('reports malformed local data without treating it as empty', () => {
    const storage = makeStorage();
    storage.values.set(scopedCategoryKey(ACCOUNT_A, 'notes'), '{invalid');
    const result = inspectLocal(storage, ACCOUNT_A, 'notes');
    expect(result.count).toBeNull();
    expect(result.problem).toBeTruthy();
  });
});
