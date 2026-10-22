import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const sql = readFileSync(
  new URL('../docs/supabase/011_job_reports_33_11.sql', import.meta.url),
  'utf8',
);

test('reports are private and RLS enabled', () => {
  assert.match(sql, /ENABLE ROW LEVEL SECURITY/);
  assert.match(sql, /REVOKE ALL ON public\.nexo_public_job_reports/);
});

test('reporter comes from authenticated token', () => {
  assert.match(sql, /reporter := \(select auth\.uid\(\)\)/);
  assert.match(sql, /auth\.role\(\) <> 'authenticated'/);
});

test('client cannot report self or unpublished jobs', () => {
  assert.match(sql, /p\.owner_id <> reporter/);
  assert.match(sql, /p\.visibility = 'published'/);
  assert.match(sql, /p\.moderation_status = 'approved'/);
});

test('one report per user and post', () => {
  assert.match(sql, /UNIQUE \(post_id, reporter_id\)/);
  assert.match(sql, /ON CONFLICT \(post_id, reporter_id\) DO NOTHING/);
});

test('client cannot moderate reports', () => {
  assert.match(sql, /auth\.role\(\) <> 'service_role'/);
  assert.match(sql, /GRANT EXECUTE ON FUNCTION public\.nexo_review_report_33_11\(uuid, text\) TO service_role/);
});
