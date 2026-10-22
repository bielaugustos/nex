import { describe, expect, it } from 'vitest';
import {
  mapCommunityOpportunity34_14,
  mergeCommunityOpportunities34_14,
  upsertPrivateApplication34_14,
} from './communityUnified34_14.mjs';

const post = {
  publicPostId: '3ddc30ad-177f-48a6-8a2d-f6da41ce8e81',
  title: 'Auxiliar',
  company: 'Exemplo',
  description: 'Descrição',
  applicationUrl: 'https://example.org',
};

describe('communityUnified34_14', () => {
  it('maps a public announcement as a read-only community opportunity', () => {
    const job = mapCommunityOpportunity34_14(post);

    expect(job.source).toBe('community');
    expect(job.publicReadOnly).toBe(true);
    expect(job.status).toBe('Disponível');
  });

  it('does not duplicate a publication when a local copy exists', () => {
    const result = mergeCommunityOpportunities34_14(
      [{ id: 'local', publicPostId: post.publicPostId }],
      [post],
    );

    expect(result).toHaveLength(1);
  });

  it('deduplicates repeated public announcements', () => {
    expect(mergeCommunityOpportunities34_14([], [post, post])).toHaveLength(1);
  });

  it('persists private tracking without changing the remote announcement', () => {
    const job = mapCommunityOpportunity34_14(post);
    const tracked = upsertPrivateApplication34_14([], { ...job, status: 'Interesse' });
    const advanced = upsertPrivateApplication34_14(tracked, {
      ...tracked[0],
      status: 'Entrevista',
    });

    expect(tracked[0].status).toBe('Interesse');
    expect(advanced).toHaveLength(1);
    expect(advanced[0].status).toBe('Entrevista');
  });
});
