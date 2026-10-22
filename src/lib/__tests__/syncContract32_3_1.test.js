import { describe, expect, it } from 'vitest';
import {
  SYNC_CATEGORIES,
  makeChange,
  enqueueChange,
  readQueue,
  compareWithServer,
  listLocalCandidates,
  stableRecordSignature,
} from '../syncContract32_3_1.js';

const A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const B = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const memory = () => {
  const values = new Map();
  return {
    getItem: (key) => (values.has(key) ? values.get(key) : null),
    setItem: (key, value) => values.set(key, value),
  };
};

describe('sync contract 32.3.1', () => {
  it('supports only sessions and notes', () => {
    expect(Object.keys(SYNC_CATEGORIES)).toEqual(['sessions', 'notes']);
  });

  it('isolates queues by authenticated owner', () => {
    const storage = memory();
    enqueueChange(storage, makeChange({ userId: A, category: 'sessions', record: { id: 'x', title: 'Foco' } }));
    expect(readQueue(storage, A)).toHaveLength(1);
    expect(readQueue(storage, B)).toHaveLength(0);
  });

  it('does not change original data', () => {
    const storage = memory();
    const record = { id: 'x', title: 'Original' };
    enqueueChange(storage, makeChange({ userId: A, category: 'notes', record }));
    record.title = 'Alterado';
    expect(readQueue(storage, A)[0].record.title).toBe('Original');
  });

  it('coalesces changes without losing original baseline', () => {
    const storage = memory();
    enqueueChange(storage, makeChange({
      userId: A,
      category: 'notes',
      record: { id: 'x', body: 'B' },
      baseSignature: 'original',
    }));
    enqueueChange(storage, makeChange({
      userId: A,
      category: 'notes',
      record: { id: 'x', body: 'C' },
      baseSignature: 'changed',
    }));
    expect(readQueue(storage, A)).toMatchObject([{ baseSignature: 'original', record: { body: 'C' } }]);
  });

  it('detects conflicts rather than overwriting unknown cloud records', () => {
    const change = makeChange({ userId: A, category: 'notes', record: { id: 'x', body: 'Local' } });
    expect(compareWithServer(change, { id: 'x', body: 'Nuvem' })).toBe('conflict-unverified-baseline');
  });

  it('detects changed remote baseline', () => {
    const remote = { id: 'x', body: 'Old' };
    const change = makeChange({
      userId: A,
      category: 'notes',
      record: { id: 'x', body: 'New' },
      baseSignature: stableRecordSignature(remote),
    });
    expect(compareWithServer(change, remote)).toBe('candidate-update');
    expect(compareWithServer(change, { id: 'x', body: 'Other' })).toBe('conflict-changed');
  });

  it('rejects unexpected legacy shape rather than corrupting data', () => {
    const storage = memory();
    storage.setItem('nexo_diary-entries', '{}');
    expect(() => listLocalCandidates(storage, 'notes')).toThrow();
  });

  it('never performs remote requests', () => {
    const storage = memory();
    enqueueChange(storage, makeChange({ userId: A, category: 'sessions', record: { id: 'a' } }));
    expect(readQueue(storage, A)[0].status).toBe('pending');
  });
});
