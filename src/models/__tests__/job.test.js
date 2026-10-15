import { describe, it, expect } from 'vitest';
import { createJob, filterJobs, validTypes, validCategories } from '../job.js';

describe('createJob', () => {
  it('cria uma vaga válida com defaults', () => {
    const job = createJob({
      title: 'Desenvolvedor',
      company: 'Tech Co',
    });
    expect(job.title).toBe('Desenvolvedor');
    expect(job.company).toBe('Tech Co');
    expect(job.type).toBe('Tempo Integral');
    expect(job.category).toBe('Tecnologia');
    expect(job.verified).toBe(false);
  });

  it('lança erro quando title é omitido', () => {
    expect(() => createJob({ company: 'x' })).toThrow('Job requires a valid title');
  });

  it('lança erro quando company é omitido', () => {
    expect(() => createJob({ title: 'x' })).toThrow('Job requires a valid company');
  });

  it('lança erro para type inválido', () => {
    expect(() =>
      createJob({ title: 'x', company: 'y', type: 'Bla' })
    ).toThrow('Invalid job type');
  });

  it('lança erro para category inválida', () => {
    expect(() =>
      createJob({ title: 'x', company: 'y', category: 'Bla' })
    ).toThrow('Invalid category');
  });
});

describe('filterJobs', () => {
  const jobs = [
    createJob({ id: 1, title: 'Dev', company: 'A', category: 'Tecnologia', location: 'Remoto' }),
    createJob({ id: 2, title: 'Analista', company: 'B', category: 'Logística', location: 'São Paulo' }),
    createJob({ id: 3, title: 'Designer', company: 'C', category: 'Design', location: 'Remoto' }),
  ];

  it('filtra por query no título ou empresa', () => {
    const result = filterJobs(jobs, { query: 'dev' });
    expect(result).toHaveLength(1);
    expect(result[0].title).toBe('Dev');
  });

  it('filtra por localização', () => {
    const result = filterJobs(jobs, { location: 'remoto' });
    expect(result).toHaveLength(2);
  });

  it('filtra por categoria', () => {
    const result = filterJobs(jobs, { category: 'Tecnologia' });
    expect(result).toHaveLength(1);
  });

  it('filtra por salvo quando onlySaved é true', () => {
    const result = filterJobs(jobs, { onlySaved: true, savedIds: [1] });
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe(1);
  });

  it('retorna todas quando sem filtros', () => {
    const result = filterJobs(jobs, {});
    expect(result).toHaveLength(3);
  });
});

describe('validTypes', () => {
  it('contém tipos válidos', () => {
    expect(validTypes).toContain('Tempo Integral');
    expect(validTypes).toContain('Contrato');
  });
});
