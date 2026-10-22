import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const sql = fs.readFileSync(
  new URL('../docs/supabase/012_hybrid_moderation_34_12.sql', import.meta.url),
  'utf8',
);

test('guard uses authenticated context and owner lock', () => {
  assert.match(sql, /auth\.role\(\) <> 'authenticated'/);
  assert.match(sql, /pg_advisory_xact_lock/);
});
test('server decides approval and risk gating', () => {
  assert.match(sql, /safe_post AND recent_auto < 2/);
  assert.match(sql, /NEW\.moderation_status:='pending'/);
});
test('client cannot directly set moderation decisions', () => {
  assert.match(sql, /Only trusted moderation can set review status/);
});
test('published rows must be approved by the database guard', () => {
  assert.match(sql, /visibility='published' AND moderation_status='approved'/);
});
