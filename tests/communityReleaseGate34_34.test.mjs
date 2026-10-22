import test from 'node:test';
import assert from 'node:assert/strict';
import {
  inspectEvidence34_34,
  templateEvidence34_34,
  REQUIRED,
} from '../src/lib/communityReleaseGate34_34.mjs';

test('unverified template stays blocked', () => {
  const result = inspectEvidence34_34(templateEvidence34_34());
  assert.equal(result.status, 'BLOCKED');
  assert.equal(result.checks.length, 10);
});

test('status passed without evidence is insufficient', () => {
  const data = templateEvidence34_34();
  data.checks[REQUIRED[0]] = {
    status: 'passed',
    evidence: '',
    verifiedAt: new Date().toISOString(),
  };
  assert.equal(inspectEvidence34_34(data).checks[0].status, 'missing_or_incomplete');
});

test('all evidenced checks still require human release review', () => {
  const data = templateEvidence34_34();
  for (const id of REQUIRED) {
    data.checks[id] = {
      status: 'passed',
      evidence: 'Registro de validação manual em ambiente de homologação',
      verifiedAt: '2026-10-22T12:00:00Z',
    };
  }
  assert.equal(
    inspectEvidence34_34(data).status,
    'EVIDENCE_COMPLETE_REQUIRES_HUMAN_RELEASE_REVIEW',
  );
});
