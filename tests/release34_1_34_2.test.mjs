import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { planIntegration } from '../scripts/release/integration-plan-34_1.mjs';
import { listFiles, releaseCandidate } from '../scripts/release/rc-manifest-34_2.mjs';

function fixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nexo-rc-'));
  return {
    root,
    put(file, content = '') {
      const full = path.join(root, file);
      fs.mkdirSync(path.dirname(full), { recursive: true });
      fs.writeFileSync(full, content);
    },
    done() {
      fs.rmSync(root, { recursive: true, force: true });
    },
  };
}

test('integration audit blocks missing components', () => {
  const fixtureState = fixture();
  try {
    assert.ok(planIntegration(fixtureState.root).some((check) => check.result === 'BLOCK'));
  } finally {
    fixtureState.done();
  }
});

test('integration does not claim deployment from SQL presence', () => {
  const fixtureState = fixture();
  try {
    fixtureState.put('docs/supabase/007_beta_cohort_33_1.sql', 'select 1');
    assert.equal(
      planIntegration(fixtureState.root).find((check) => check.id === '007_beta_cohort_33_1.sql').result,
      'REVIEW',
    );
  } finally {
    fixtureState.done();
  }
});

test('manifest lists only dist files with real SHA256', () => {
  const fixtureState = fixture();
  try {
    fixtureState.put('dist/index.html', 'nexo');
    fixtureState.put('server/.env', 'SECRET');
    const manifest = releaseCandidate(fixtureState.root);
    assert.equal(manifest.files.length, 1);
    assert.match(manifest.files[0].sha256, /^[a-f\d]{64}$/);
    assert.equal(manifest.status, 'BLOCKED_UNTIL_LIVE_VALIDATION');
  } finally {
    fixtureState.done();
  }
});

test('manifest prevents packaging symbolic links', () => {
  const fixtureState = fixture();
  try {
    fixtureState.put('dist/index.html', 'ok');
    fs.symlinkSync('index.html', path.join(fixtureState.root, 'dist', 'link'));
    assert.throws(() => listFiles(fixtureState.root), /simbólico/);
  } finally {
    fixtureState.done();
  }
});

test('manifest prevents sensitive files inside dist', () => {
  const fixtureState = fixture();
  try {
    fixtureState.put('dist/.env', 'SECRET');
    assert.throws(() => listFiles(fixtureState.root), /proibido/);
  } finally {
    fixtureState.done();
  }
});

test('build absence remains blocked', () => {
  const fixtureState = fixture();
  try {
    assert.equal(releaseCandidate(fixtureState.root).buildPresent, false);
  } finally {
    fixtureState.done();
  }
});

test('current project page is recognized by integration plan', () => {
  const fixtureState = fixture();
  try {
    fixtureState.put(
      'src/pages/Jobs.jsx',
      'PublicJobFeed33_14 OwnedPublicJobs33_18 JobReport33_12',
    );
    fixtureState.put('src/components/PublicJobFeed33_14.jsx');
    fixtureState.put('src/components/OwnedPublicJobs33_18.jsx');
    fixtureState.put('src/components/JobReport33_12.jsx');
    const checks = planIntegration(fixtureState.root);
    assert.equal(checks.find((check) => check.id === 'public_feed').result, 'PASS');
    assert.equal(checks.find((check) => check.id === 'owned_ads').result, 'PASS');
  } finally {
    fixtureState.done();
  }
});
