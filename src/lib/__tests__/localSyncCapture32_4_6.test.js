import { describe, expect, it } from 'vitest';
import { captureLocalChanges } from '../localSyncCapture32_4_6.mjs';
import { readOperations } from '../syncQueue32_4_5.mjs';

const ACCOUNT_A = '123e4567-e89b-42d3-a456-426614174000';
const ACCOUNT_B = '123e4567-e89b-42d3-a456-426614174001';
const RECORD_ID = '123e4567-e89b-42d3-a456-426614174002';

function makeStorage() {
  const data = new Map();
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
  };
}

describe('localSyncCapture32_4_6', () => {
  it('stages a new note as pending', () => {
    const storage = makeStorage();
    captureLocalChanges(storage, {
      userId: ACCOUNT_A,
      key: 'diary-entries',
      previous: [],
      next: [{ id: RECORD_ID, title: 'X' }],
    });
    expect(readOperations(storage, ACCOUNT_A)[0].status).toBe('pending');
  });

  it('marks an edit without a baseline as needing review', () => {
    const storage = makeStorage();
    captureLocalChanges(storage, {
      userId: ACCOUNT_A,
      key: 'sessions',
      previous: [{ id: RECORD_ID, title: 'A' }],
      next: [{ id: RECORD_ID, title: 'B' }],
    });
    expect(readOperations(storage, ACCOUNT_A)[0].status).toBe('needs_review');
  });

  it('retains local deletions for review', () => {
    const storage = makeStorage();
    captureLocalChanges(storage, {
      userId: ACCOUNT_A,
      key: 'sessions',
      previous: [{ id: RECORD_ID }],
      next: [],
    });
    const operation = readOperations(storage, ACCOUNT_A)[0];
    expect(operation.operation).toBe('delete');
    expect(operation.status).toBe('needs_review');
  });

  it('does not create a queue entry for unchanged data', () => {
    const storage = makeStorage();
    captureLocalChanges(storage, {
      userId: ACCOUNT_A,
      key: 'sessions',
      previous: [{ id: RECORD_ID }],
      next: [{ id: RECORD_ID }],
    });
    expect(readOperations(storage, ACCOUNT_A)).toHaveLength(0);
  });

  it('skips visitors and unsupported categories', () => {
    const storage = makeStorage();
    captureLocalChanges(storage, {
      userId: 'guest',
      key: 'sessions',
      previous: [],
      next: [{ id: RECORD_ID }],
    });
    captureLocalChanges(storage, {
      userId: ACCOUNT_A,
      key: 'rules',
      previous: [],
      next: [{ id: RECORD_ID }],
    });
    expect(readOperations(storage, ACCOUNT_A)).toHaveLength(0);
  });

  it('keeps operations separated between accounts', () => {
    const storage = makeStorage();
    captureLocalChanges(storage, {
      userId: ACCOUNT_A,
      key: 'sessions',
      previous: [],
      next: [{ id: RECORD_ID }],
    });
    expect(readOperations(storage, ACCOUNT_B)).toHaveLength(0);
  });

  it('ignores legacy non-UUID IDs', () => {
    const storage = makeStorage();
    captureLocalChanges(storage, {
      userId: ACCOUNT_A,
      key: 'sessions',
      previous: [],
      next: [{ id: 'old-string' }],
    });
    expect(readOperations(storage, ACCOUNT_A)).toHaveLength(0);
  });
});
