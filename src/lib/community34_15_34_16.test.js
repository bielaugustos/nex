import { describe, expect, it } from 'vitest';
import {
  inferPublicCategory34_15,
  sortCommunityJobs34_15,
} from './communityFilters34_15.mjs';
import {
  reconcilePublicCopy34_16,
  reconcileCommunityCopies34_16,
} from './communityRefresh34_16.mjs';

describe('community filters and refresh', () => {
  it('classifies technology and logistics vacancies', () => {
    expect(inferPublicCategory34_15({ title: 'Desenvolvedor Front-end' })).toBe('Tecnologia');
    expect(inferPublicCategory34_15({ title: 'Auxiliar de logística' })).toBe('Logística');
  });

  it('keeps unrecognized jobs in Outros', () => {
    expect(inferPublicCategory34_15({ title: 'Especialista' })).toBe('Outros');
  });

  it('sorts read-only public jobs newest first', () => {
    const rows = sortCommunityJobs34_15([
      { id: 'a', publicPostId: 'a', publicReadOnly: true, publishedAt: '2026-01-01' },
      { id: 'b', publicPostId: 'b', publicReadOnly: true, publishedAt: '2026-02-01' },
    ]);

    expect(rows.map((row) => row.id)).toEqual(['b', 'a']);
  });

  it('updates public content while preserving private tracking', () => {
    const result = reconcilePublicCopy34_16(
      {
        id: 'public:1',
        publicPostId: '1',
        status: 'Entrevista',
        applicationEvents: [{ type: 'note' }],
        title: 'Antigo',
      },
      {
        id: 'public:1',
        publicPostId: '1',
        title: 'Novo',
        status: 'Disponível',
      },
    );

    expect(result.title).toBe('Novo');
    expect(result.status).toBe('Entrevista');
    expect(result.applicationEvents).toHaveLength(1);
  });

  it('does not reconcile unrelated or editable records', () => {
    expect(reconcilePublicCopy34_16(
      { id: 'x', publicPostId: 'a', title: 'Local' },
      { publicPostId: 'b', title: 'Remoto' },
    ).title).toBe('Local');

    const result = reconcileCommunityCopies34_16(
      [{ id: 'x', publicPostId: 'a', title: 'Editável', publicReadOnly: false }],
      [{ publicPostId: 'a', title: 'Remoto' }],
    );
    expect(result[0].title).toBe('Editável');
  });
});
