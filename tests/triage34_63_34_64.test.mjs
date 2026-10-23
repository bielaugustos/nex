import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatJobSyncTriage34_63,
  triageJobSync34_63,
} from '../src/lib/jobSyncTriage34_63.mjs';
import {
  assessBetaEvidence34_64,
  betaEvidenceChecks34_64,
} from '../src/lib/betaEvidenceGate34_64.mjs';

test('blocked audit never becomes healthy', () => {
  assert.equal(triageJobSync34_63({ status: 'blocked' }).status, 'blocked');
});

test('empty audit remains read-only and explicitly scoped', () => {
  const result = triageJobSync34_63({ status: 'reviewed', issues: [], mayBePartial: false });
  assert.equal(result.releaseApproved, false);
  assert.equal(result.confidence, 'scoped');
});

test('partial remote query is never labelled complete', () => {
  const result = triageJobSync34_63({ status: 'reviewed', issues: [], mayBePartial: true });
  assert.equal(result.confidence, 'partial');
  assert.equal(result.warnings.length, 1);
});

test('duplicates group correctly without exposing job data', () => {
  const result = triageJobSync34_63({
    status: 'reviewed',
    issues: [
      { type: 'duplicate_public_link', localId: 'secret' },
      { type: 'duplicate_public_link', postId: 'secret' },
    ],
  });
  assert.equal(result.groups[0].count, 2);
  assert.doesNotMatch(JSON.stringify(result), /secret/);
});

test('ambiguous missing post is not described as deletion', () => {
  const result = triageJobSync34_63({
    status: 'reviewed',
    issues: [{ type: 'remote_not_visible_or_missing' }],
  });
  assert.match(formatJobSyncTriage34_63(result), /RLS|pagina/);
});

test('unexpected problem is classified without crashing', () => {
  const result = triageJobSync34_63({
    status: 'reviewed',
    issues: [{ type: 'other' }],
  });
  assert.equal(result.groups[0].severity, 'unknown');
});

test('release is blocked if evidence is absent', () => {
  const result = assessBetaEvidence34_64();
  assert.equal(result.status, 'BLOCKED');
  assert.equal(result.completed, 0);
});

test('partial evidence does not unlock beta', () => {
  const result = assessBetaEvidence34_64({
    visitor_feed: { result: 'passed', proof: 'Verified anon sample' },
  });
  assert.equal(result.completed, 1);
  assert.equal(result.status, 'BLOCKED');
});

test('all evidence still requires human review', () => {
  const evidence = Object.fromEntries(
    betaEvidenceChecks34_64.map((id) => [id, {
      result: 'passed',
      proof: 'test scenario evidence',
    }]),
  );
  const result = assessBetaEvidence34_64(evidence);
  assert.equal(result.status, 'READY_FOR_HUMAN_REVIEW');
  assert.equal(result.automaticRelease, false);
});

test('unsupported notes cannot count as proof', () => {
  assert.equal(assessBetaEvidence34_64({
    visitor_feed: { result: 'passed', proof: 'ok' },
  }).completed, 0);
});
