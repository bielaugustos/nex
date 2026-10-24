import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { decideWithdrawal34_26, reconcileTrackedJob34_26 } from '../src/lib/withdrawalSafety34_26.mjs';

const A = '11111111-1111-4111-8111-111111111111';
const B = '22222222-2222-4222-8222-222222222222';

test('arquivamento exige confirmação e proprietário', () => {
  assert.throws(() => decideWithdrawal34_26({
    ownerId: A, verifiedUserId: B, postOwnerId: A, postId: B, confirmed: true,
  }));
  assert.deepEqual(decideWithdrawal34_26({
    ownerId: A, verifiedUserId: A, postOwnerId: A, postId: B, confirmed: true,
  }), { id: B, visibility: 'archived' });
});

test('histórico privado é preservado ao retirar publicação', () => {
  const job = {
    notes: 'meu histórico',
    applicationEvents: [{ stage: 'Entrevista' }],
    applicationUrl: 'https://example.org',
  };
  const result = reconcileTrackedJob34_26(job, null);
  assert.equal(result.notes, job.notes);
  assert.deepEqual(result.applicationEvents, job.applicationEvents);
  assert.equal(result.applicationUrl, null);
  assert.equal(result.publicListingUnavailable, true);
});

test('instalador não altera interface inesperada', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nexo3429-'));
  try {
    fs.mkdirSync(path.join(tmp, 'src/pages'), { recursive: true });
    const file = path.join(tmp, 'src/pages/Jobs.jsx');
    fs.writeFileSync(file, 'export default function Jobs(){return null}');
    const result = spawnSync(
      process.execPath,
      [path.resolve('scripts/installers/active/install-34_29.mjs'), '--apply'],
      { cwd: tmp, encoding: 'utf8' },
    );
    assert.notEqual(result.status, 0);
    assert.equal(fs.readFileSync(file, 'utf8'), 'export default function Jobs(){return null}');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('a integração não altera estilos', () => {
  const source = fs.readFileSync('scripts/installers/active/install-34_29.mjs', 'utf8');
  assert.ok(!source.includes('jobPortal.css'));
  assert.ok(!source.includes('styles/'));
});
