import test from 'node:test';
import assert from 'node:assert/strict';
import { summarizeJobSyncReview34_65 } from '../src/lib/jobSyncSummary34_65.mjs';
import { prioritizeBetaBlockers34_66 } from '../src/lib/betaBlockers34_66.mjs';
import { betaEvidenceChecks34_64 } from '../src/lib/betaEvidenceGate34_64.mjs';

test('bloqueia diagnóstico ausente', () => {
  const result = summarizeJobSyncReview34_65(null);
  assert.equal(result.status, 'blocked');
  assert.equal(result.releaseApproved, false);
});

test('agrupa divergências por prioridade', () => {
  const result = summarizeJobSyncReview34_65({
    status: 'reviewed',
    issues: [{ type: 'visibility_mismatch' }, { type: 'duplicate_public_link' }],
  });
  assert.equal(result.total, 2);
  assert.equal(result.groups[0].severity, 'high');
});

test('consulta parcial sempre requer revisão', () => {
  const result = summarizeJobSyncReview34_65({
    status: 'reviewed',
    issues: [],
    mayBePartial: true,
  });
  assert.equal(result.requiresManualReview, true);
});

test('nenhuma divergência não libera o beta', () => {
  const result = summarizeJobSyncReview34_65({
    status: 'reviewed',
    issues: [],
    mayBePartial: false,
  });
  assert.equal(result.releaseApproved, false);
});

test('evidências ausentes mostram bloqueadores', () => {
  const result = prioritizeBetaBlockers34_66();
  assert.equal(result.blockers.length, 10);
  assert.equal(result.blockers[0].priority, 'critical');
});

test('evidência parcial ainda mantém lançamento bloqueado', () => {
  const result = prioritizeBetaBlockers34_66({
    visitor_feed: { result: 'passed', proof: 'teste manual com visitante' },
  });
  assert.equal(result.completed, 1);
  assert.equal(result.status, 'BLOCKED_PENDING_HUMAN_APPROVAL');
});

test('mesmo todas as evidências documentadas exigem revisão humana', () => {
  const evidence = Object.fromEntries(
    betaEvidenceChecks34_64.map((id) => [id, {
      result: 'passed',
      proof: 'evidência de homologação externa',
    }]),
  );
  const result = prioritizeBetaBlockers34_66(evidence);
  assert.equal(result.blockers.length, 0);
  assert.equal(result.automaticRelease, false);
});
