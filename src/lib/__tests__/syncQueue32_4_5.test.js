import { describe, expect, it } from 'vitest';
import {
  readOperations,
  stageOperation,
  summarizeOperations,
  transitionOperation,
} from '../syncQueue32_4_5.mjs';

const ACCOUNT_A = '123e4567-e89b-42d3-a456-426614174000';
const ACCOUNT_B = '123e4567-e89b-42d3-a456-426614174001';

function makeStorage() {
  const data = new Map();
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
  };
}

describe('syncQueue32_4_5', () => {
  it('isolates operations by account', () => {
    const storage = makeStorage();
    stageOperation(storage, { userId: ACCOUNT_A, category: 'notes', recordId: 'one' });
    expect(readOperations(storage, ACCOUNT_A)).toHaveLength(1);
    expect(readOperations(storage, ACCOUNT_B)).toHaveLength(0);
  });

  it('preserves the original baseline when restaging a record', () => {
    const storage = makeStorage();
    stageOperation(storage, {
      userId: ACCOUNT_A,
      category: 'notes',
      recordId: 'one',
      baseRevision: 3,
    });
    stageOperation(storage, {
      userId: ACCOUNT_A,
      category: 'notes',
      recordId: 'one',
      baseRevision: 4,
    });
    expect(readOperations(storage, ACCOUNT_A)).toHaveLength(1);
    expect(readOperations(storage, ACCOUNT_A)[0].baseRevision).toBe(3);
  });

  it('does not confirm without remote evidence', () => {
    const storage = makeStorage();
    stageOperation(storage, { userId: ACCOUNT_A, category: 'sessions', recordId: 'x' });
    expect(() => transitionOperation(
      storage,
      ACCOUNT_A,
      'sessions',
      'x',
      'confirmed',
    )).toThrow('remoto');
    expect(readOperations(storage, ACCOUNT_A)[0].status).toBe('pending');
  });

  it('tracks conflicts in the summary', () => {
    const storage = makeStorage();
    stageOperation(storage, { userId: ACCOUNT_A, category: 'notes', recordId: 'x' });
    transitionOperation(storage, ACCOUNT_A, 'notes', 'x', 'conflict', { reason: 'Revisão antiga' });
    expect(summarizeOperations(readOperations(storage, ACCOUNT_A)).conflict).toBe(1);
  });

  it('confirms only with explicit remote evidence', () => {
    const storage = makeStorage();
    stageOperation(storage, { userId: ACCOUNT_A, category: 'notes', recordId: 'x' });
    transitionOperation(storage, ACCOUNT_A, 'notes', 'x', 'confirmed', { remoteConfirmed: true });
    expect(readOperations(storage, ACCOUNT_A)[0].status).toBe('confirmed');
  });

  it('rejects invalid accounts and corrupted data', () => {
    const storage = makeStorage();
    expect(() => readOperations(storage, 'invalid')).toThrow();
    storage.setItem(`nexo:sync:v2:operations:${ACCOUNT_A}`, '{bad');
    expect(() => readOperations(storage, ACCOUNT_A)).toThrow('corrompida');
  });
});
