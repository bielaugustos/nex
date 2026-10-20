import { randomUUID } from 'node:crypto';

const ALLOWED = new Set(['queued', 'deferred', 'attempt', 'accepted', 'retry', 'retired', 'discarded', 'cancelled']);
const MAX_EVENTS = 200;
const ALLOWED_REASONS = new Set(['focus_active', 'preferences', 'retryable', 'subscription_gone', 'permanent_error', 'retry_exhausted', 'expired', 'device_missing', 'disabled', 'none']);

// No endpoint, subscription, notification content, session, ownerId or token is stored.
export function createDeliveryDiagnostics(table, clock = () => Date.now()) {
  function record({ outcome, category, reason = 'none', attempt = 0 } = {}) {
    if (!ALLOWED.has(outcome)) return;
    const at = clock();
    const safe = {
      at: new Date(at).toISOString(),
      outcome,
      category: ['focus', 'habits', 'journal', 'career'].includes(category) ? category : 'other',
      reason: ALLOWED_REASONS.has(reason) ? reason : 'none',
      attempt: Math.max(0, Math.min(6, Number(attempt) || 0)),
    };
    table.set(`${String(at).padStart(13, '0')}:${randomUUID()}`, safe);
    const keys = [...table].map(([key]) => key).sort();
    for (const key of keys.slice(0, Math.max(0, keys.length - MAX_EVENTS))) table.delete(key);
  }
  function report(limit = 30) {
    const n = Number.isFinite(Number(limit)) ? Math.max(1, Math.min(100, Math.floor(Number(limit)))) : 30;
    const all = [...table].sort(([a], [b]) => a.localeCompare(b)).map(([, e]) => e);
    const counts = Object.fromEntries([...ALLOWED].map((status) => [status, 0]));
    for (const event of all) if (Object.hasOwn(counts, event.outcome)) counts[event.outcome]++;
    return { counts, retained: all.length, events: all.slice(-n).reverse() };
  }
  return { record, report };
}
