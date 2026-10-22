import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canArchive33_18,
  canPublish33_18,
  countStatuses33_18,
  filterJobs33_18,
  status33_18,
} from '../src/lib/jobPresentation33_18.mjs';

const rows = [
  { title: 'Desenvolvedor', company_name: 'Acme', visibility: 'draft', moderation_status: 'pending' },
  { title: 'Designer', company_name: 'Beta', visibility: 'draft', moderation_status: 'approved' },
  { title: 'Analista', company_name: 'Acme', visibility: 'published', moderation_status: 'approved' },
  { title: 'Operador', company_name: 'C', visibility: 'archived', moderation_status: 'pending' },
  { title: 'Engenheiro', company_name: 'D', visibility: 'draft', moderation_status: 'rejected' },
];

test('classifies states without exposing content', () => {
  assert.deepEqual(rows.map(status33_18), [
    'pending',
    'approved',
    'published',
    'archived',
    'rejected',
  ]);
});

test('filters by state and searches title/company', () => {
  assert.equal(filterJobs33_18(rows, 'approved').length, 1);
  assert.equal(filterJobs33_18(rows, 'all', 'acme').length, 2);
});

test('keeps status counts consistent', () => {
  const counts = countStatuses33_18(rows);
  assert.equal(counts.all, 5);
  assert.equal(counts.published, 1);
});

test('publishes only an approved draft', () => {
  assert.equal(canPublish33_18(rows[1]), true);
  assert.equal(canPublish33_18(rows[2]), false);
});

test('archives only draft or published rows', () => {
  assert.equal(canArchive33_18(rows[0]), true);
  assert.equal(canArchive33_18(rows[3]), false);
});
