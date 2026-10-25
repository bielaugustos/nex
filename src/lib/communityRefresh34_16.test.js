import { describe, expect, it } from 'vitest';
import { removeMissingCommunityCopies34_16 } from './communityRefresh34_16.mjs';

describe('community refresh cleanup', () => {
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
