import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const sql = readFileSync(
  new URL('../docs/supabase/009_public_jobs_moderation_33_7.sql', import.meta.url),
  'utf8',
);

test('creates review column and trigger', () => {
  assert.match(sql, /ADD COLUMN IF NOT EXISTS moderation_status/);
  assert.match(sql, /CREATE TRIGGER nexo_jobs_moderation_guard_33_7/);
});

test('preexisting public records are unpublished for review', () => {
  assert.match(sql, /UPDATE public\.nexo_public_job_posts\s+SET visibility\s*=\s*'draft'/);
});

test('prevents self approval', () => {
  assert.match(sql, /Only moderators can change moderation status/);
});

test('requires approval for publication', () => {
  assert.match(sql, /Moderator approval required to publish/);
});

test('invalidates prior approval after content changes', () => {
  assert.match(sql, /NEW\.moderation_status := 'pending'/);
});

test('has restrictive RLS conditions', () => {
  assert.ok((sql.match(/AS RESTRICTIVE/g) || []).length >= 3);
});

test('limits number of new submissions', () => {
  assert.match(sql, /recent_count >= 5/);
});
