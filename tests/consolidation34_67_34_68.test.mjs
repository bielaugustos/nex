import test from 'node:test';
import assert from 'node:assert/strict';
import { consolidateBetaStatus34_67 } from '../src/lib/betaConsolidation34_67.mjs';
import { betaEvidenceChecks34_64 } from '../src/lib/betaEvidenceGate34_64.mjs';

test('sem entradas bloqueia sem inventar integridade', () => {
  const result = consolidateBetaStatus34_67();
  assert.equal(result.status, 'BLOCKED_PENDING_HUMAN_APPROVAL');
  assert.equal(result.synchronization.status, 'blocked');
  assert.equal(result.pending.length, 11);
});

test('consulta parcial não libera beta', () => {
  const result = consolidateBetaStatus34_67({
    syncReview: { status: 'reviewed', issues: [], mayBePartial: true },
  });
  assert.equal(result.synchronization.partial, true);
  assert.equal(result.pending[0].id, 'sync_review');
});

test('divergências são agrupadas sem mutação da origem', () => {
  const issues = [{ type: 'duplicate_public_link' }, { type: 'duplicate_public_link' }];
  const result = consolidateBetaStatus34_67({
    syncReview: { status: 'reviewed', issues },
  });
  assert.equal(result.synchronization.total, 2);
  assert.equal(result.synchronization.groups[0].count, 2);
  assert.equal(issues.length, 2);
});

test('mesmo evidências completas exigem análise humana', () => {
  const evidence = Object.fromEntries(
    betaEvidenceChecks34_64.map((id) => [id, {
      result: 'passed',
      proof: 'evidência de teste validada',
    }]),
  );
  const result = consolidateBetaStatus34_67({
    syncReview: { status: 'reviewed', issues: [] },
    evidence,
  });
  assert.equal(result.evidence.completed, 10);
  assert.equal(result.pending.length, 0);
  assert.equal(result.automaticRelease, false);
  assert.equal(result.status, 'BLOCKED_PENDING_HUMAN_APPROVAL');
});

test('não inclui texto de prova no resultado', () => {
  const result = consolidateBetaStatus34_67({
    evidence: {
      visitor_feed: { result: 'passed', proof: 'token_privado_nao_vazar' },
    },
  });
  assert.doesNotMatch(JSON.stringify(result), /token_privado_nao_vazar/);
});
