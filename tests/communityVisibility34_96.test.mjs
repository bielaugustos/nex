import test from 'node:test';
import assert from 'node:assert/strict';
import { unifyCommunityVisibility34_18 as unify } from '../src/lib/communityVisibility34_18.mjs';

const own = { id: 'own', source: 'manual', title: 'Private' };
const published = {
  id: 'public:1',
  source: 'community',
  publicReadOnly: true,
  communityVisible: true,
  publicPostId: '1',
};
const stale = {
  id: 'public:2',
  source: 'community',
  publicReadOnly: true,
  communityVisible: true,
  publicPostId: '2',
};

test('Comunidade somente posts remotos confirmados', () => {
  assert.deepEqual(unify([own, stale], [published], 'community'), [published]);
});

test('Todas inclui manual e comunidade sem duplicar', () => {
  assert.deepEqual(unify([own, { ...own, id: 'mirror', publicPostId: '1' }], [published], 'Todas'), [own, published]);
});

test('Manual nunca exibe comunidade', () => {
  assert.deepEqual(unify([own, stale], [published], 'manual'), [own]);
});

test('Sem publicações remotas a comunidade fica vazia', () => {
  assert.deepEqual(unify([stale, own], [], 'community'), []);
});
