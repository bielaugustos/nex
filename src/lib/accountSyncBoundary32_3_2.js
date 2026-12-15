/** NEXO 32.3.2 — Account identity boundary for future synchronization.
 * No React hooks, no network I/O, no mutation of NEXO's legacy local data.
 * On logout or account switch, fail closed until the new identity is verified.
 */
import { queueStorageKey, readQueue } from './syncContract32_3_1.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function normalizeVerifiedUserId(user) {
  if (!user || typeof user.id !== 'string' || !UUID.test(user.id)) {
    throw new Error('Identidade Supabase nao verificada.');
  }
  return user.id.toLowerCase();
}

export function createAccountSyncBoundary() {
  let activeUserId = null;
  let epoch = 0;
  return Object.freeze({
    status() {
      return Object.freeze({ activeUserId, epoch, authorized: activeUserId !== null });
    },
    invalidate() {
      activeUserId = null;
      epoch += 1;
      return epoch;
    },
    activateVerified(user) {
      const nextId = normalizeVerifiedUserId(user);
      if (nextId !== activeUserId) {
        activeUserId = nextId;
        epoch += 1;
      }
      return Object.freeze({ userId: nextId, epoch });
    },
    capture() {
      if (!activeUserId) throw new Error('Sincronizacao bloqueada: conta nao verificada.');
      return Object.freeze({ userId: activeUserId, epoch });
    },
    assertActive(ticket) {
      if (!ticket || !activeUserId || ticket.userId !== activeUserId || ticket.epoch !== epoch) {
        throw new Error('Operacao cancelada: sessao alterada.');
      }
      return activeUserId;
    },
    readOwnQueue(storage, ticket) {
      const ownerId = this.assertActive(ticket);
      return readQueue(storage, ownerId);
    },
    ownQueueKey(ticket) {
      return queueStorageKey(this.assertActive(ticket));
    },
  });
}

/** Each async operation must re-check after awaiting a remote call. */
export async function withVerifiedAccount(boundary, supabase, operation) {
  if (!supabase?.auth?.getUser || typeof operation !== 'function') {
    throw new Error('Dependencias invalidas.');
  }
  const verificationEpoch = boundary.invalidate();
  const { data, error } = await supabase.auth.getUser();
  if (boundary.status().epoch !== verificationEpoch) {
    throw new Error('Operacao cancelada: sessao alterada durante verificacao.');
  }
  if (error || !data?.user) throw new Error('Sessao Supabase ausente ou invalida.');
  const ticket = boundary.activateVerified(data.user);
  const result = await operation(ticket, () => boundary.assertActive(ticket));
  boundary.assertActive(ticket);
  return result;
}
