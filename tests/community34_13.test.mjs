import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const installer = new URL('../scripts/installers/active/install-34_13.mjs', import.meta.url).pathname;

test('component queries approved public jobs and supports reporting/search', () => {
  const source = fs.readFileSync(
    new URL('../src/components/CommunityPosts34_13.jsx', import.meta.url),
    'utf8',
  );
  assert.match(source, /fetchApprovedPublicJobs33_14/);
  assert.match(source, /JobReport33_12/);
  assert.match(source, /search/);
});

test('installer moves public feed into community filter', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nexo34-'));
  try {
    fs.mkdirSync(path.join(root, 'src/pages'), { recursive: true });
    const source = `import PublicJobFeed33_14 from '../components/PublicJobFeed33_14.jsx';
function Page(){return <><PublicJobFeed33_14 /><div className="nexo-jobs-list" key={\`search-results-\${search}\`}></div></>}`;
    const target = path.join(root, 'src/pages/Jobs.jsx');
    fs.writeFileSync(target, source);
    const result = spawnSync(process.execPath, [installer, '--apply'], {
      cwd: root,
      encoding: 'utf8',
    });
    assert.equal(result.status, 0, result.stderr);
    const output = fs.readFileSync(target, 'utf8');
    assert.doesNotMatch(output, /<PublicJobFeed33_14 \/>/);
    assert.match(output, /source === 'community'/);
    assert.match(output, /CommunityPosts34_13/);
    const again = spawnSync(process.execPath, [installer, '--apply'], {
      cwd: root,
      encoding: 'utf8',
    });
    assert.equal(again.status, 0, again.stderr);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
