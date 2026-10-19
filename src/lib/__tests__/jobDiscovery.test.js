import { describe, expect, it } from 'vitest';
import { filterJobs } from '../jobRecords.js';

const jobs = [
  {
    id: 'a',
    title: 'Desenvolvedor React',
    company: 'Alfa',
    location: 'São Paulo',
    category: 'Tecnologia',
    source: 'community',
    status: 'Interesse',
  },
  {
    id: 'b',
    title: 'Designer',
    company: 'Beta',
    location: 'Remoto',
    category: 'Design',
    source: 'manual',
    status: 'Aberta',
  },
];

describe('descoberta de oportunidades — etapa 27.3', () => {
  it('mostra todas as vagas sem filtros obrigatórios', () => {
    expect(filterJobs(jobs)).toHaveLength(2);
  });

  it('filtra por texto sem diferenciar maiúsculas', () => {
    expect(filterJobs(jobs, { query: 'REACT' }).map((job) => job.id)).toEqual(['a']);
  });

  it('filtra por localização', () => {
    expect(filterJobs(jobs, { location: 'remoto' }).map((job) => job.id)).toEqual(['b']);
  });

  it('filtra a origem da comunidade', () => {
    expect(filterJobs(jobs, { source: 'community' }).map((job) => job.id)).toEqual(['a']);
  });

  it('não mistura anúncios próprios com acompanhamento', () => {
    expect(filterJobs(jobs, { source: 'community', status: 'Interesse' }).map((job) => job.id)).toEqual(['a']);
  });
});
