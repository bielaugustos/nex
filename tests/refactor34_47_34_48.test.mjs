import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  publishJob34_47,
  retractJob34_47,
  archiveJobPublication34_47,
} from '../src/lib/jobPublicationService34_47.mjs';
import { planLocalDelete34_31, deleteOwnedJob34_31 } from '../src/lib/safeDelete34_31.mjs';

const UUID = '00000000-0000-4000-8000-000000000001';
const job = { id: UUID, title: 'Vaga', publicPostId: UUID };

test('publicar exige vaga', async () => {
  await assert.rejects(publishJob34_47({}, null), /inválida/);
});

test('retirada exige vínculo', async () => {
  await assert.rejects(retractJob34_47({}, { id: UUID }), /vínculo/);
});

test('arquivamento privado não chama rede', async () => {
  const result = await archiveJobPublication34_47({}, { id: UUID });
  assert.deepEqual(result, { archived: false, privateOnly: true });
});

test('falha remota não permite remoção local', async () => {
  let removed = false;
  await assert.rejects(deleteOwnedJob34_31({
    job,
    confirm: async () => true,
    withdraw: async () => { throw new Error('offline'); },
    removeLocal: async () => { removed = true; },
  }), /offline/);
  assert.equal(removed, false);
});

test('cancelar não remove local', async () => {
  let removed = false;
  const result = await deleteOwnedJob34_31({
    job,
    confirm: async () => false,
    withdraw: async () => {},
    removeLocal: async () => { removed = true; },
  });
  assert.equal(result.ok, false);
  assert.equal(removed, false);
});

test('vaga compartilhada exige retirada remota', () => {
  assert.equal(planLocalDelete34_31(job).remoteWithdrawalRequired, true);
});

test('instalador preserva a apresentação', () => {
  const source = readFileSync(new URL('../scripts/installers/active/install-34_47.mjs', import.meta.url), 'utf8');
  assert.equal(source.includes('jobPortal.css'), false);
  assert.equal(source.includes('34.45'), true);
});
