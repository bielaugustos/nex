import { describe, expect, it } from 'vitest';
import { createAccountSyncBoundary, withVerifiedAccount } from '../accountSyncBoundary32_3_2.js';

const A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const B = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const store = new Map();
const storage = {
  getItem: (key) => store.get(key) ?? null,
  setItem: (key, value) => store.set(key, value),
};

describe('32.3.2 account boundary', () => {
  it('blocks unauthenticated reads', () => {
    const boundary = createAccountSyncBoundary();
    expect(() => boundary.capture()).toThrow();
  });

  it('scopes queue key and rejects stale account tickets', () => {
    const boundary = createAccountSyncBoundary();
    const ticketA = boundary.activateVerified({ id: A });
    expect(boundary.ownQueueKey(ticketA)).toContain(A);
    const ticketB = boundary.activateVerified({ id: B });
    expect(boundary.ownQueueKey(ticketB)).toContain(B);
    expect(() => boundary.readOwnQueue(storage, ticketA)).toThrow();
    expect(boundary.readOwnQueue(storage, ticketB)).toEqual([]);
  });

  it('invalidates tickets on logout', () => {
    const boundary = createAccountSyncBoundary();
    const ticket = boundary.activateVerified({ id: A });
    boundary.invalidate();
    expect(() => boundary.assertActive(ticket)).toThrow();
  });

  it('refuses invalid user ids', () => {
    const boundary = createAccountSyncBoundary();
    expect(() => boundary.activateVerified({ id: 'not-a-uuid' })).toThrow();
  });

  it('checks session from auth and fails closed on error', async () => {
    const boundary = createAccountSyncBoundary();
    const auth = { auth: { getUser: async () => ({ data: { user: { id: A } }, error: null }) } };
    await expect(withVerifiedAccount(boundary, auth, async (ticket, verify) => verify())).resolves.toBe(A);
    await expect(withVerifiedAccount(
      boundary,
      { auth: { getUser: async () => ({ error: new Error('expired') }) } },
      async () => 42,
    )).rejects.toThrow();
    expect(() => boundary.capture()).toThrow();
  });

  it('rejects results of in-flight work after logout', async () => {
    const boundary = createAccountSyncBoundary();
    const auth = { auth: { getUser: async () => ({ data: { user: { id: A } } }) } };
    await expect(withVerifiedAccount(boundary, auth, async () => {
      boundary.invalidate();
      return 'stale';
    })).rejects.toThrow();
  });
});
