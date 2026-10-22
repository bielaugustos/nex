// Structured telemetry without payload, headers, tokens, email, or IP addresses.
const SAFE_EVENT = new Set([
  'push_attempt',
  'push_delivered',
  'push_failed',
  'scheduler_tick',
  'auth_denied',
  'backup_success',
  'backup_failed',
  'health_check',
]);
const SAFE_OUTCOME = new Set(['ok', 'error', 'skipped']);
const SAFE_CODES = new Set(['NETWORK', 'AUTH', 'RATE_LIMIT', 'DB', 'TIMEOUT', 'UNKNOWN']);

export function safeDiagnostic(event, {
  outcome = 'ok',
  durationMs = null,
  code = null,
} = {}) {
  if (!SAFE_EVENT.has(event)) throw new TypeError('Unsupported diagnostic event');
  if (!SAFE_OUTCOME.has(outcome)) throw new TypeError('Unsupported outcome');
  const duration = Number.isFinite(durationMs)
    ? Math.min(3600000, Math.max(0, Math.round(durationMs)))
    : null;
  return JSON.stringify({
    at: new Date().toISOString(),
    event,
    outcome,
    ...(duration !== null ? { durationMs: duration } : {}),
    ...(SAFE_CODES.has(code) ? { code } : {}),
  });
}

export function emitDiagnostic(event, details = {}, write = console.info) {
  write(safeDiagnostic(event, details));
}
