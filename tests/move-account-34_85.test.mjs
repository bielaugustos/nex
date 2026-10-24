import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const source = fs.readFileSync(new URL('../scripts/installers/active/move-account-34_85.mjs', import.meta.url), 'utf8');
assert.ok(source.includes('34.85 dry-run'));

function fixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nexo85-'));
  fs.mkdirSync(path.join(root, 'src/pages'), { recursive: true });
  fs.writeFileSync(
    path.join(root, 'src/pages/Focus.jsx'),
    "import NexoAccount from '../components/NexoAccount.jsx';\nexport default () => <NexoAccount />;",
  );
  fs.writeFileSync(
    path.join(root, 'src/pages/Habits.jsx'),
    "import DataManagement from '../components/DataManagement.jsx';\nexport default () => <>\n      <DataManagement />\n</>;",
  );
  return root;
}

const installer = new URL('../scripts/installers/active/move-account-34_85.mjs', import.meta.url).pathname;

test('dry-run does not mutate files', () => {
  const root = fixture();
  const focusPath = path.join(root, 'src/pages/Focus.jsx');
  const before = fs.readFileSync(focusPath, 'utf8');
  execFileSync('node', [installer], { cwd: root });
  assert.equal(fs.readFileSync(focusPath, 'utf8'), before);
});

test('moves exactly one card and is idempotent', () => {
  const root = fixture();
  execFileSync('node', [installer, '--apply', '--confirm'], { cwd: root });
  execFileSync('node', [installer, '--apply', '--confirm'], { cwd: root });
  const habits = fs.readFileSync(path.join(root, 'src/pages/Habits.jsx'), 'utf8');
  const focus = fs.readFileSync(path.join(root, 'src/pages/Focus.jsx'), 'utf8');
  assert.equal(habits.split('<NexoAccount />').length - 1, 1);
  assert.equal(focus.includes('NexoAccount'), false);
});

test('blocks unknown structural divergences', () => {
  const root = fixture();
  fs.writeFileSync(path.join(root, 'src/pages/Habits.jsx'), 'export default () => null;');
  assert.throws(() => execFileSync('node', [installer, '--apply', '--confirm'], {
    cwd: root,
    stdio: 'pipe',
  }));
});
