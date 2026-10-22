import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const sql = readFileSync(
  new URL('../docs/supabase/010_moderation_audit_33_9.sql', import.meta.url),
  'utf8',
);

test('review RPC only allows service_role', () => {
  assert.match(sql, /auth\.role\(\) <> 'service_role'/);
  assert.match(sql, /GRANT EXECUTE[^;]+ TO service_role/);
  assert.match(sql, /REVOKE ALL ON FUNCTION[^;]+FROM PUBLIC, anon, authenticated/);
});

test('review decision updates and logs atomically', () => {
  assert.match(sql, /UPDATE public\.nexo_public_job_posts/);
  assert.match(sql, /INSERT INTO public\.nexo_public_job_moderation_log/);
  assert.match(sql, /WHERE id = p_id AND moderation_status = 'pending' AND visibility = 'draft'/);
});

test('approval does not directly publish', () => {
  assert.match(sql, /SET moderation_status = p_decision, visibility = 'draft', published_at = NULL/);
});

test('logs are protected by RLS', () => {
  assert.match(sql, /ENABLE ROW LEVEL SECURITY/);
  assert.match(sql, /REVOKE ALL ON public\.nexo_public_job_moderation_log FROM PUBLIC, anon, authenticated/);
});
