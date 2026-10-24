import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { planLocalDelete34_31, deleteOwnedJob34_31 } from '../src/lib/safeDelete34_31.mjs';

const id = '3ddc30ad-177f-48a6-8a2d-f6da41ce8e81';

test('private job can be deleted without contacting remote', async () => {
  let calls = 0;
  const result = await deleteOwnedJob34_31({
    job: { id: 'l1' },
    confirm: () => true,
    withdraw: () => { throw new Error('should not call'); },
    removeLocal: () => { calls += 1; },
  });
  assert.equal(result.ok, true);
  assert.equal(calls, 1);
});

test('published linked job requires confirmed server withdrawal', async () => {
  const job = { id: 'l2', publicPostId: id };
  let calls = 0;
  await assert.rejects(deleteOwnedJob34_31({
    job,
    confirm: () => true,
    withdraw: async () => ({ removedFromPublicFeed: false }),
    removeLocal: () => { calls += 1; },
  }));
  assert.equal(calls, 0);
});

test('successful server withdrawal precedes local deletion', async () => {
  const order = [];
  const result = await deleteOwnedJob34_31({
    job: { id: 'l2', publicPostId: id },
    confirm: () => true,
    withdraw: async () => {
      order.push('remote');
      return { removedFromPublicFeed: true };
    },
    removeLocal: () => { order.push('local'); },
  });
  assert.equal(result.ok, true);
  assert.deepEqual(order, ['remote', 'local']);
});

test('legacy community share without verified ID fails closed', () => {
  assert.equal(planLocalDelete34_31({ id: 'local', communityVisible: true }).reason, 'unverified_legacy_publication');
  assert.equal(planLocalDelete34_31({ id: 'local', communityPublishState: 'pending' }).allowed, false);
});

test('invalid public IDs fail closed', () => {
  assert.equal(planLocalDelete34_31({ id: 'l2', publicPostId: 'not-a-uuid' }).allowed, false);
});

test('cancel leaves local and remote untouched', async () => {
  let calls = 0;
  const result = await deleteOwnedJob34_31({
    job: { id: 'l2', publicPostId: id },
    confirm: () => false,
    withdraw: () => { calls += 1; },
    removeLocal: () => { calls += 1; },
  });
  assert.equal(result.reason, 'cancelled');
  assert.equal(calls, 0);
});

test('remote failure does not remove local record', async () => {
  let deleted = false;
  await assert.rejects(deleteOwnedJob34_31({
    job: { id: 'l2', publicPostId: id },
    confirm: () => true,
    withdraw: () => { throw new Error('offline'); },
    removeLocal: () => { deleted = true; },
  }));
  assert.equal(deleted, false);
});

test('installer rejects an unexpected interface', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nexo3431-'));
  try {
    fs.mkdirSync(path.join(tmp, 'src/pages'), { recursive: true });
    const file = path.join(tmp, 'src/pages/Jobs.jsx');
    fs.writeFileSync(file, 'export default function Jobs(){return null}');
    const result = spawnSync(
      process.execPath,
      [path.resolve('scripts/installers/active/install-34_31.mjs'), '--apply'],
      { cwd: tmp, encoding: 'utf8' },
    );
    assert.notEqual(result.status, 0);
    assert.equal(fs.readFileSync(file, 'utf8'), 'export default function Jobs(){return null}');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
