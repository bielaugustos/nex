import { describe, expect, it } from 'vitest';
import { acceptedCommunityView34_24 } from './communityAcceptance34_24.mjs';

const post = {
  id: 'post-1',
  title: 'Vaga atualizada',
  visibility: 'published',
  moderation_status: 'approved',
};

describe('acceptedCommunityView34_24', () => {
  it('maps approved posts to the current read-only community format', () => {
    const [job] = acceptedCommunityView34_24([], [post], 'community');

    expect(job).toMatchObject({
      id: 'public:post-1',
      publicPostId: 'post-1',
      source: 'community',
      publicReadOnly: true,
      communityVisible: true,
    });
  });

  it('preserves private tracking on the owner record in the combined view', () => {
    const [job] = acceptedCommunityView34_24([{
      id: 'local-1',
      source: 'manual',
      publicPostId: 'post-1',
      myStatus: 'Entrevista',
      notes: 'Anotacao privada',
      applicationEvents: [{ id: 'event-1' }],
    }], [post]);

    expect(job).toMatchObject({
      id: 'local-1',
      title: 'Vaga atualizada',
      source: 'manual',
      publicReadOnly: false,
      myStatus: 'Entrevista',
      notes: 'Anotacao privada',
      applicationEvents: [{ id: 'event-1' }],
    });
  });
});
