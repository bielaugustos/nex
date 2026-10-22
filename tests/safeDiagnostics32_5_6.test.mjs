import test from 'node:test';
import assert from 'node:assert/strict';
import { emitDiagnostic, safeDiagnostic } from '../server/ops/safeDiagnostics32_5_6.mjs';

test('outputs an allowlisted diagnostic', () => {
  const value = JSON.parse(safeDiagnostic('push_failed', {
    outcome: 'error',
    code: 'NETWORK',
    durationMs: 5,
  }));
  assert.equal(value.event, 'push_failed');
  assert.equal(value.code, 'NETWORK');
});

test('does not include arbitrary private fields', () => {
  const line = safeDiagnostic('auth_denied', {
    email: 'secret@domain.tld',
    token: 'abc',
    message: 'private',
    code: 'raw-secret',
  });
  for (const value of ['secret@domain.tld', 'abc', 'private', 'raw-secret']) {
    assert.equal(line.includes(value), false);
  }
});

test('rejects arbitrary events and statuses', () => {
  assert.throws(() => safeDiagnostic('email_login'));
  assert.throws(() => safeDiagnostic('health_check', { outcome: 'secret' }));
});

test('normalizes duration', () => {
  const value = JSON.parse(safeDiagnostic('health_check', { durationMs: -10 }));
  assert.equal(value.durationMs, 0);
});

test('emitter produces single record', () => {
  const rows = [];
  emitDiagnostic('scheduler_tick', {}, (value) => rows.push(value));
  assert.equal(rows.length, 1);
});
