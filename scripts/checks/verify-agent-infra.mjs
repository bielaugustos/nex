import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (path) => readFileSync(resolve(root, path), 'utf8');
const docs = [
  'README.md', 'AUDIT.md', 'ROADMAP.md', 'DECISIONS.md',
  'DEVELOPMENT_LOG.md', 'RUNBOOK.md', 'QUALITY_BASELINE.md',
];
for (const file of docs) {
  const path = 'docs/agent-studio/' + file;
  assert.ok(existsSync(resolve(root, path)), 'Missing ' + path);
  assert.ok(read(path).trim().startsWith('# '), 'Missing document heading: ' + path);
}
const agents = read('AGENTS.md');
assert.ok(agents.includes('bielaugustos/nex'), 'Official repository not recorded');
assert.ok(agents.includes('npm run verify:beta -- --full'), 'Existing quality gate not referenced');
const roadmap = read('docs/agent-studio/ROADMAP.md');
const ids = [...roadmap.matchAll(/^\| (NX-\d+) \|/gm)].map((match) => match[1]);
assert.ok(ids.length >= 9, 'Roadmap entries missing');
assert.equal(new Set(ids).size, ids.length, 'Duplicate roadmap IDs');
const index = read('docs/agent-studio/README.md');
for (const file of docs.filter((file) => file !== 'README.md')) {
  assert.ok(index.includes('](' + file + ')'), 'Index link missing: ' + file);
}
const pkg = JSON.parse(read('package.json'));
const lock = JSON.parse(read('package-lock.json'));
assert.ok(pkg.scripts['verify:beta'], 'Beta verification command missing');
assert.equal(pkg.version, lock.version, 'Version differs from lockfile');
console.log('Agent infrastructure integrity OK. This is not an application or security test.');
