import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateRelease34_79 } from '../scripts/release/release-gates-34_79.mjs';

test('sem evidências mantém beta bloqueado', () => {
  const result = evaluateRelease34_79();
  assert.equal(result.readiness, 'BLOCKED');
  assert.equal(result.documented, 0);
});

test('evidência parcial não desbloqueia lançamento', () => {
  const result = evaluateRelease34_79({
    auth_rls: { status: 'passed', evidence: 'ambiente homologacao' },
  });
  assert.equal(result.documented, 1);
  assert.equal(result.readiness, 'BLOCKED');
});

test('valor booleano não conta como aprovação', () => {
  assert.equal(evaluateRelease34_79({ auth_rls: true }).documented, 0);
});

test('evidência curta não é aceita', () => {
  assert.equal(
    evaluateRelease34_79({ auth_rls: { status: 'passed', evidence: 'ok' } }).documented,
    0,
  );
});

test('revisão humana continua obrigatória mesmo com evidências', () => {
  const keys = [
    'auth_rls', 'anonymous_jobs', 'private_data', 'moderation', 'withdrawal_recovery',
    'backup_restore', 'pwa_update', 'push_auth', 'privacy_terms', 'operations',
  ];
  const documented = Object.fromEntries(keys.map((key) => [
    key,
    { status: 'passed', evidence: 'revisão manual ticket #123' },
  ]));
  const result = evaluateRelease34_79(documented);
  assert.equal(result.readiness, 'READY_FOR_REVIEW');
  assert.equal(result.verdict, 'HUMAN_APPROVAL_REQUIRED');
});

test('número de requisitos é estável', () => {
  assert.equal(evaluateRelease34_79().total, 10);
});
