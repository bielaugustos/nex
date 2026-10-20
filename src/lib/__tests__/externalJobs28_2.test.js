import { describe, expect, it, vi } from 'vitest';
import {
  validateFeedUrl, parseExternalFeed, mergeExternalJobs, fetchExternalFeed,
} from '../externalJobs.js';

const url = 'https://vagas.exemplo.org/feed.json';
const sample = [{
  id: 'abc',
  title: 'Desenvolvedor React',
  company: 'Empresa X',
  url: 'https://vagas.exemplo.org/abc',
  modality: 'Remoto',
  category: 'Tecnologia',
}];

describe('etapa 28.2 — importação externa', () => {
  it('recusa URLs inseguras e credenciais', () => {
    expect(() => validateFeedUrl('http://exemplo.org')).toThrow();
    expect(() => validateFeedUrl('******exemplo.org')).toThrow();
    expect(validateFeedUrl(url)).toBe(url);
  });

  it('valida esquema, limite e duplicações dentro do feed', () => {
    expect(parseExternalFeed({ jobs: sample }, url)).toHaveLength(1);
    expect(() => parseExternalFeed([{ title: 'Sem ID', company: 'X' }], url)).toThrow();
    expect(() => parseExternalFeed([...sample, ...sample], url)).toThrow();
    expect(() => parseExternalFeed(Array(101).fill(sample[0]), url)).toThrow();
    expect(() => parseExternalFeed([{ ...sample[0], url: 'javascript:alert(1)' }], url)).toThrow();
  });

  it('importa uma única vez, preserva anúncios manuais e não altera candidaturas', () => {
    const original = { id: 'mine', source: 'manual', title: 'Minha vaga', company: 'Eu' };
    const imported = parseExternalFeed(sample, url);
    const first = mergeExternalJobs([original], imported, 123);
    expect(first.added).toBe(1);
    expect(first.jobs[0]).toMatchObject({
      source: 'community',
      status: 'Disponível',
      externalId: 'abc',
    });
    expect(first.jobs[1]).toBe(original);
    const changed = { ...first.jobs[0], status: 'Entrevista', notes: 'Não sobrescrever' };
    const second = mergeExternalJobs([changed, original], imported, 456);
    expect(second.added).toBe(0);
    expect(second.skipped).toBe(1);
    expect(second.jobs[0]).toBe(changed);
  });

  it('consulta somente por GET sem credenciais nem currículo', async () => {
    const fetcher = vi.fn(async () => ({
      ok: true,
      headers: { get: () => null },
      text: async () => JSON.stringify(sample),
    }));
    const result = await fetchExternalFeed(url, { fetcher });
    expect(result).toHaveLength(1);
    expect(fetcher).toHaveBeenCalledWith(
      url,
      expect.objectContaining({
        method: 'GET',
        credentials: 'omit',
        redirect: 'error',
      }),
    );
    expect(JSON.stringify(fetcher.mock.calls)).not.toContain('curriculo');
  });
});
