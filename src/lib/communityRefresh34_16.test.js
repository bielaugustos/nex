import { describe, expect, it } from 'vitest';
import {
  reconcilePublicCopy34_16,
  removeMissingCommunityCopies34_16,
} from './communityRefresh34_16.mjs';

describe('community refresh cleanup', () => {
  it('preserves local application preparation when the feed refreshes', () => {
    const local = {
      id: 'public:post-1',
      publicPostId: 'post-1',
      publicReadOnly: true,
      source: 'community',
      applicationPreparation: { resume: 'CV', coverLetter: 'Carta' },
    };
    const remote = { publicPostId: 'post-1', title: 'Dev', company: 'Empresa' };

    expect(reconcilePublicCopy34_16(local, remote).applicationPreparation).toEqual(
      local.applicationPreparation,
    );
  });

  it('removes local community copies missing from the remote feed', () => {
    const rows = [
      { id: 'manual', source: 'manual' },
      { id: 'example', source: 'community', status: 'Disponível' },
      { id: 'tracked', source: 'community', publicPostId: 'post-1', status: 'Entrevista' },
    ];

    expect(removeMissingCommunityCopies34_16(rows, [{ publicPostId: 'post-1' }]))
      .toEqual([rows[0], rows[2]]);
  });

  it('removes all community copies when the successful remote result is empty', () => {
    const rows = [{ id: 'tracked', source: 'community', publicPostId: 'post-1' }];

    expect(removeMissingCommunityCopies34_16(rows, [])).toEqual([]);
  });
});
