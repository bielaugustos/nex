import { describe, expect, it } from 'vitest';
import {
  deleteOwnedPublication35_01,
  mergeOwnedJobMetrics35_03,
  mergeOwnedPublication35_01,
  reconcileOwnedPublications35_01,
} from './ownedPublication35_01.mjs';

const owner = '11111111-1111-4111-8111-111111111111';
const postId = '09dda30a-038b-439b-b946-ba3808d6ccd0';

function clientFor({ existing, fetchError = null, deleteResult = null, deleteError = null } = {}) {
  const query = {
    select() { return this; },
    eq() { return this; },
    limit: async () => ({ data: existing ? [existing] : [], error: fetchError }),
    maybeSingle: async () => ({ data: existing || null, error: fetchError }),
    delete() { return this; },
  };
  query.select = function select() { return this; };
  query.delete = function remove() {
    return {
      eq: () => ({
        eq: () => ({
          select: () => ({
            maybeSingle: async () => ({ data: deleteResult, error: deleteError }),
          }),
        }),
      }),
    };
  };
  return {
    auth: { getUser: async () => ({ data: { user: { id: owner } } }) },
    from: () => query,
  };
}

describe('reconciliação de publicações próprias 35.01', () => {
  it('marca publicação aprovada como publicada sem trocar a vaga local', () => {
    const [job] = reconcileOwnedPublications35_01(
      [{ id: 'local', source: 'manual', communityVisible: false }],
      [{
        id: 'remote',
        local_record_id: 'local',
        owner_id: owner,
        visibility: 'published',
        moderation_status: 'approved',
      }],
      owner,
    );

    expect(job).toMatchObject({
      id: 'local',
      publicPostId: 'remote',
      communityVisible: true,
      communityPublishState: 'published',
    });
  });

  it('mantém publicação pendente fora do feed', () => {
    const [job] = reconcileOwnedPublications35_01(
      [{ id: 'local', source: 'manual' }],
      [{
        id: 'remote',
        local_record_id: 'local',
        owner_id: owner,
        visibility: 'draft',
        moderation_status: 'pending',
      }],
      owner,
    );

    expect(job.communityPublishState).toBe('pending');
    expect(job.communityVisible).toBe(false);
  });

  it('não substitui vínculo remoto divergente', () => {
    const job = {
      id: 'local',
      source: 'manual',
      publicPostId: 'original',
    };

    expect(reconcileOwnedPublications35_01(
      [job],
      [{
        id: 'different',
        local_record_id: 'local',
        owner_id: owner,
        visibility: 'published',
        moderation_status: 'approved',
      }],
      owner,
    )[0]).toEqual(job);
  });

  it('normaliza estados publicados, pendentes e arquivados', () => {
    expect(mergeOwnedPublication35_01(
      { id: 'local', source: 'manual' },
      { id: 'remote', visibility: 'archived', moderation_status: 'pending' },
    )).toMatchObject({
      publicPostId: 'remote',
      communityVisible: false,
      communityPublishState: 'archived',
    });
  });

  it('considera ausente uma publicação já removida', async () => {
    await expect(deleteOwnedPublication35_01(clientFor(), postId, 'local'))
      .resolves.toEqual({ removed: true, alreadyAbsent: true });
  });

  it('aplica métricas remotas à vaga local vinculada', () => {
    const jobs = mergeOwnedJobMetrics35_03(
      [
        { id: 'local', publicPostId: 'remote' },
        { id: 'other', publicPostId: 'other-post' },
      ],
      [{ post_id: 'remote', views: 1, candidates_in_process: 2, closed: 1 }],
    );

    expect(jobs[0]).toMatchObject({
      viewsCount: 1,
      candidatesCount: 2,
      closedCandidatesCount: 1,
    });
    expect(jobs[1]).not.toHaveProperty('viewsCount');
  });

  it('associa métricas pelo identificador local quando o publicPostId ainda não foi salvo', () => {
    const [job] = mergeOwnedJobMetrics35_03(
      [{ id: 'local' }],
      [{ post_id: 'remote', views: 1, candidates_in_process: 0, closed: 0 }],
      [{ id: 'remote', local_record_id: 'local' }],
    );

    expect(job.viewsCount).toBe(1);
  });

  it('bloqueia vínculo local divergente', async () => {
    await expect(deleteOwnedPublication35_01(
      clientFor({ existing: { id: postId, owner_id: owner, local_record_id: 'other' } }),
      postId,
      'local',
    )).rejects.toThrow('Vínculo remoto divergente');
  });

  it('confirma a exclusão remota', async () => {
    await expect(deleteOwnedPublication35_01(
      clientFor({
        existing: { id: postId, owner_id: owner, local_record_id: 'local' },
        deleteResult: { id: postId },
      }),
      postId,
      'local',
    )).resolves.toEqual({ removed: true, alreadyAbsent: false });
  });

  it('preserva o registro local quando o delete falha', async () => {
    await expect(deleteOwnedPublication35_01(
      clientFor({
        existing: { id: postId, owner_id: owner, local_record_id: 'local' },
        deleteError: new Error('network'),
      }),
      postId,
      'local',
    )).rejects.toThrow('não confirmou a exclusão');
  });
});
