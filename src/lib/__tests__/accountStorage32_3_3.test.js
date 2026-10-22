import { describe, expect, it } from 'vitest';
import { accountScope, scopedKey, scopedStorage } from '../accountStorage32_3_3.js';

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
});
