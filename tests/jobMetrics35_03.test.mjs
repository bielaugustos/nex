import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const sql = readFileSync(
  new URL('../docs/supabase/020_job_metrics_35_03.sql', import.meta.url),
  'utf8',
);

test('metrics require explicit consent', () => {
  assert.equal((sql.match(/p_consent IS DISTINCT FROM TRUE/g) || []).length, 2);
});

test('receipt identities are not directly exposed', () => {
  assert.match(
    sql,
    /REVOKE ALL ON public\.nexo_job_application_receipts_35_03 FROM PUBLIC, anon, authenticated/,
  );
});

test('owner metrics are scoped to auth.uid', () => {
  assert.match(sql, /p\.owner_id = \(SELECT auth\.uid\(\)\)/);
});

test('views are deduplicated per person and post', () => {
  assert.match(sql, /PRIMARY KEY \(post_id, viewer_id\)/);
});

test('applications are deduplicated per person and post', () => {
  assert.match(sql, /PRIMARY KEY \(post_id, applicant_id\)/);
});

test('events require approved published posts', () => {
  assert.equal(
    (sql.match(/visibility = 'published'\s+AND moderation_status = 'approved'/g) || []).length,
    2,
  );
});

test('client functions are limited to authenticated users', () => {
  assert.match(
    sql,
    /GRANT EXECUTE ON FUNCTION public\.nexo_record_job_view_35_03\(uuid, boolean\) TO authenticated/,
  );
  assert.match(
    sql,
    /GRANT EXECUTE ON FUNCTION public\.nexo_record_application_35_03\(uuid, text, boolean\) TO authenticated/,
  );
});
