import test from 'node:test';
import assert from 'node:assert/strict';
import { getImportPreview, prepareImport } from '../src/lib/localAccountImport.js';

const id = '06e3891c-4638-41f6-8567-7e880dcdb8c8';

function memory() {
  const map = new Map();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => map.set(key, value),
    key: (index) => [...map.keys()][index] ?? null,
    get length() {
      return map.size;
    },
  };
}

test('importa somente vagas privadas e ignora comunidade e anúncios públicos', () => {
  const store = memory();
  store.setItem(`nexo:account:${id}:nexo_jobs`, JSON.stringify([
    { id: 'a', source: 'manual', title: 'Privada' },
    { id: 'b', source: 'community', title: 'Comunitária' },
    { id: 'c', source: 'manual', communityVisible: true, title: 'Pública' },
    { id: 'd', title: 'Local legada' },
  ]));

  const preview = getImportPreview(store, id);
  assert.equal(preview.find((item) => item.key === 'private-jobs').count, 2);

  const [result] = prepareImport(store, ['private-jobs'], id);
  assert.deepEqual(result.data.value.map((job) => job.id), ['a', 'd']);
  assert.equal(result.key, 'private-jobs');
});
