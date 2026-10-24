import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { analyzeDeleteFlow34_46, shouldRemoveLocally34_45 } from '../scripts/audit/deleteFlow34_46.mjs';

const baseline = readFileSync('src/pages/Jobs.jsx', 'utf8');

test('34.45: exclusão no código do projeto não é antecipada', () => {
  assert.equal(analyzeDeleteFlow34_46(baseline).valid, true);
});

test('34.46: detecta regressão de remoção prematura', () => {
  const faulty = baseline.replace(
    '  const remove = async (job) => {',
    '  const remove = async (job) => {\n    setJobs((current) => current.filter((item) => item.id !== job.id));',
  );
  assert.equal(analyzeDeleteFlow34_46(faulty).valid, false);
});

test('não permite remoção antes de confirmar', () => {
  assert.equal(shouldRemoveLocally34_45({
    confirmed: false,
    remoteRequired: false,
    remoteConfirmed: false,
  }), false);
});

test('não permite remoção remota pendente', () => {
  assert.equal(shouldRemoveLocally34_45({
    confirmed: true,
    remoteRequired: true,
    remoteConfirmed: false,
  }), false);
});

test('permite remoção local sem compartilhamento após confirmação', () => {
  assert.equal(shouldRemoveLocally34_45({
    confirmed: true,
    remoteRequired: false,
    remoteConfirmed: false,
  }), true);
});

test('permite remoção compartilhada após confirmar retirada', () => {
  assert.equal(shouldRemoveLocally34_45({
    confirmed: true,
    remoteRequired: true,
    remoteConfirmed: true,
  }), true);
});
