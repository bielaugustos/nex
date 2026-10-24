import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(
  new URL('../scripts/probes/probe-push-33_10.mjs', import.meta.url),
  'utf8',
);

test('HTTP probe is read-only', () => {
  assert.match(source, /\/api\/push\/devices/);
  assert.doesNotMatch(source, /method\s*:\s*['"](?:POST|DELETE|PUT|PATCH)/);
});

test('no credentials are printed', () => {
  assert.doesNotMatch(
    source,
    /console\.log\([^\n]*(?:NEXO_TEST_ACTIVE_TOKEN|NEXO_TEST_REVOKED_TOKEN|Authorization)/,
  );
});

test('skipped account cases prevent green pass', () => {
  assert.match(source, /skipped\) process\.exitCode/);
});
