import { describe, expect, it } from 'vitest';
import { unifyCommunityVisibility34_18 as unify } from './communityVisibility34_18.mjs';

const remote = {
  id: 'public:p1',
  publicPostId: 'p1',
  source: 'community',
  publicReadOnly: true,
  title: 'Novo',
  company: 'Empresa',
  description: 'Atualizada',
  location: 'SP',
  url: 'https://example.com',
  publishedAt: '2026-10-22',
  status: 'Disponível',
};

const mine = {
  id: 'local1',
  publicPostId: 'p1',
  source: 'manual',
  communityVisible: true,
  title: 'Antigo',
  company: 'Empresa',
  applicationEvents: [{ id: 'x' }],
  notes: 'Privada',
};

describe('community visibility', () => {
  it('shows public announcements in all and community filters', () => {
    expect(unify([], [remote], 'Todas')).toHaveLength(1);
    expect(unify([], [remote], 'community')).toHaveLength(1);
  });

  it('keeps the owner copy canonical and preserves private data', () => {
    for (const source of ['Todas', 'community']) {
      const result = unify([mine], [remote], source);
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('local1');
      expect(result[0].title).toBe('Novo');
      expect(result[0].notes).toBe('Privada');
      expect(result[0].source).toBe('manual');
    }
  });

  it('keeps remote opportunities read-only for other users', () => {
    expect(unify([], [remote], 'community')[0].publicReadOnly).toBe(true);
  });

  it('hides pending local publications from community filters', () => {
    const pending = {
      ...mine,
      publicPostId: 'p2',
      communityVisible: false,
      communityPublishState: 'pending',
    };
    expect(unify([pending], [], 'community')).toHaveLength(0);
    expect(unify([pending], [], 'Todas')).toHaveLength(1);
    expect(unify([pending], [], 'manual')).toHaveLength(1);
  });

  it('does not duplicate a saved public copy', () => {
    const saved = { ...remote, notes: 'Meu acompanhamento' };
    const result = unify([saved], [remote], 'community');
    expect(result).toHaveLength(1);
    expect(result[0].notes).toBe('Meu acompanhamento');
  });

  it('keeps withdrawn public copies out of community but in all', () => {
    const result = { ...remote, notes: 'Histórico' };
    expect(unify([result], [], 'community')).toHaveLength(0);
    expect(unify([result], [], 'Todas')).toHaveLength(1);
  });

  it('preserves legacy community records without a public id', () => {
    const legacy = { id: 'legacy', source: 'community', title: 'Exemplo' };
    expect(unify([legacy], [remote], 'community')).toHaveLength(2);
  });

  it('excludes remote-only records from the personal filter', () => {
    expect(unify([mine], [remote], 'manual').map((row) => row.id)).toEqual(['local1']);
  });
});
