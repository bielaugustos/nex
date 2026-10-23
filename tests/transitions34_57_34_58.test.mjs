import test from 'node:test';
import assert from 'node:assert/strict';
import {
  publicTransition34_57,
  replaceLocalJob34_57,
  withdrawnTransition34_57,
} from '../src/lib/jobTransitions34_57.mjs';

const job = { id: 'local', publicPostId: 'remote', title: 'Original', privateNotes: 'não publicar' };
const visibility = (value, visible) => ({ ...value, communityVisible: visible });

test('publicação confirmada fica visível', () => {
  const result = publicTransition34_57(
    job,
    { id: 'remote', visibility: 'published', moderationStatus: 'approved' },
    { setVisibility: visibility },
  );
  assert.equal(result.communityVisible, true);
  assert.equal(result.privateNotes, 'não publicar');
});

test('publicação em análise permanece pendente', () => {
  const result = publicTransition34_57(
    job,
    { id: 'remote', visibility: 'draft', moderationStatus: 'pending' },
    { setVisibility: visibility },
  );
  assert.equal(result.communityVisible, false);
  assert.equal(result.communityPublishState, 'pending');
});

test('publicação sem aprovação não aparece pública', () => {
  const result = publicTransition34_57(
    job,
    { id: 'remote', visibility: 'published', moderationStatus: 'pending' },
    { setVisibility: visibility },
  );
  assert.equal(result.communityVisible, false);
});

test('não cria outro vínculo remoto', () => {
  assert.throws(
    () => publicTransition34_57(
      job,
      { id: 'other', visibility: 'published', moderationStatus: 'approved' },
      { setVisibility: visibility },
    ),
    /divergente/,
  );
});

test('retirada altera visibilidade sem apagar notas', () => {
  const result = withdrawnTransition34_57(job, { setVisibility: visibility });
  assert.equal(result.communityPublishState, 'archived');
  assert.equal(result.privateNotes, 'não publicar');
});

test('substitui somente vaga existente', () => {
  const original = [job, { id: 'other', title: 'outra' }];
  const result = replaceLocalJob34_57(original, { ...job, title: 'Nova' });
  assert.equal(result[0].title, 'Nova');
  assert.strictEqual(result[1], original[1]);
  assert.equal(original[0].title, 'Original');
});

test('não insere outra vaga por acidente', () => {
  assert.throws(() => replaceLocalJob34_57([job], { id: 'new' }), /não encontrada/);
});

test('não substitui identidade remota', () => {
  assert.throws(
    () => replaceLocalJob34_57([job], { ...job, publicPostId: 'other' }),
    /Vínculo/,
  );
});

test('serviço sem moderação mantém published confirmado', () => {
  const result = publicTransition34_57(
    job,
    { id: 'remote', visibility: 'published' },
    { setVisibility: visibility },
  );
  assert.equal(result.communityVisible, true);
});
