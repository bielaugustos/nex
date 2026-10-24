import { describe, expect, it } from 'vitest';
import {
  accountScope,
  migrateCompletedOnboarding,
  scopedKey,
  scopedStorage,
} from '../accountStorage32_3_3.js';

const a = '11111111-1111-4111-8111-111111111111';
const b = '22222222-2222-4222-8222-222222222222';

function memory() {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
    key: (index) => [...values.keys()][index] ?? null,
    get length() { return values.size; },
  };
}

describe('account-scoped storage', () => {
  it('preserves legacy guest data without migrating it', () => {
    const store = memory();
    const guest = scopedStorage(store, 'guest');
    guest.setItem('nexo_sessions', 'guest');
    expect(scopedStorage(store, a).getItem('nexo_sessions')).toBeNull();
    expect(guest.getItem('nexo_sessions')).toBe('guest');
  });

  it('isolates account A, B and draft notes', () => {
    const store = memory();
    const accountA = scopedStorage(store, a);
    const accountB = scopedStorage(store, b);
    accountA.setItem('nexo_sessions', 'A');
    accountA.setItem('nexo:diary-draft:v1:new', 'secret');
    expect(accountB.getItem('nexo_sessions')).toBeNull();
    expect(accountB.getItem('nexo:diary-draft:v1:new')).toBeNull();
    accountB.setItem('nexo_sessions', 'B');
    expect(accountA.getItem('nexo_sessions')).toBe('A');
  });

  it('rejects untrusted scope identifiers', () => {
    expect(() => accountScope('invalid')).toThrow();
    expect(scopedKey('nexo_rules', 'guest')).toBe('nexo_rules');
  });

  it('shares completed focus and rules onboarding across account transitions', () => {
    const store = memory();
    const focus = JSON.stringify({ status: 'done' });
    const rules = JSON.stringify({ status: 'finished', endsAt: null });
    scopedStorage(store, a).setItem('nexo-focus-onboarding-v1', focus);
    scopedStorage(store, a).setItem('rules-onboarding-v1', rules);
    expect(scopedStorage(store, b).getItem('nexo-focus-onboarding-v1')).toBe(focus);
    expect(scopedStorage(store, b).getItem('rules-onboarding-v1')).toBe(rules);
  });

  it('migrates only completed legacy onboarding states', () => {
    const store = memory();
    store.setItem(`nexo:account:${a}:nexo-focus-onboarding-v1`, JSON.stringify({ status: 'done' }));
    store.setItem(`nexo:account:${a}:rules-onboarding-v1`, JSON.stringify({ status: 'intro' }));
    migrateCompletedOnboarding(store, a);
    expect(store.getItem('nexo-focus-onboarding-v1')).toContain('"done"');
    expect(store.getItem('rules-onboarding-v1')).toBeNull();
  });
});
