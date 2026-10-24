import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { transformPushSettings } from '../scripts/installers/active/install-33_4.mjs';

const sql = fs.readFileSync(
  new URL('../docs/supabase/008_beta_private_rls_33_5.sql', import.meta.url),
  'utf8',
);

test('private beta gate is restrictive and fail-closed on absent membership', () => {
  assert.match(sql, /AS RESTRICTIVE FOR ALL TO authenticated/);
  assert.match(sql, /status IN \('invited', 'active'\)/);
  assert.match(sql, /WITH CHECK/);
  assert.match(sql, /nexo_job_events/);
});

test('public posting table is not included in private gate', () => {
  assert.doesNotMatch(sql, /nexo_public_job_posts/);
});

test('push UI installer refuses unexpected shape', () => {
  assert.throws(() => transformPushSettings('random file'), /Âncora/);
});

test('push UI installer is idempotent', () => {
  const value = '// NEXO_33_4_SUPABASE_PUSH_UI';
  assert.deepEqual(transformPushSettings(value), { content: value, changed: false });
});
