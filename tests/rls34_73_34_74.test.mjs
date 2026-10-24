import test from 'node:test';
import assert from 'node:assert/strict';
import { configFromEnv } from '../scripts/release/rls-homologation-34_73.mjs';

const base = {
  NEXO_TEST_SUPABASE_URL: 'https://example.supabase.co',
  NEXO_TEST_SUPABASE_ANON_KEY: 'anon-test',
  NEXO_TEST_JWT_A: 'a',
  NEXO_TEST_JWT_B: 'b',
  NEXO_TEST_POST_ID: '00000000-0000-4000-8000-000000000001',
};

test('requires explicitly supplied staging configuration', () => {
  assert.throws(() => configFromEnv({}), /Configure/);
});

test('rejects same identity tokens', () => {
  assert.throws(() => configFromEnv({ ...base, NEXO_TEST_JWT_B: 'a' }), /diferentes/);
});

test('requires HTTPS', () => {
  assert.throws(
    () => configFromEnv({ ...base, NEXO_TEST_SUPABASE_URL: 'http://example.supabase.co' }),
    /HTTPS/,
  );
});

test('rejects invalid fixture', () => {
  assert.throws(() => configFromEnv({ ...base, NEXO_TEST_POST_ID: 'not-uuid' }), /UUID/);
});

test('read only is default', () => {
  assert.equal(configFromEnv(base).liveWrite, false);
});

test('write is explicit opt-in', () => {
  assert.equal(configFromEnv({ ...base, NEXO_TEST_ENABLE_WRITES: 'yes' }).liveWrite, true);
});
