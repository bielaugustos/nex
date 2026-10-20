import { describe, expect, it } from 'vitest';
import { previewExternalSync, syncExternalJobs } from '../externalJobSync.js';

const feed = 'https://example.org/jobs.json';
const key = `${feed}::one`;
const old = {
  id: '1',
  source: 'community',
  externalFeed: feed,
  externalKey: key,
  title: 'Original',
  status: 'Entrevista',
  notes: 'Preservar',
  applicationEvents: [{ stage: 'Entrevista' }],
  applicationPreparation: { coverLetter: 'Carta' },
};
const fresh = {
  feedUrl: feed,
  externalKey: key,
  title: 'Atualizada',
  company: 'Empresa',
  location: 'Remoto',
  category: 'Tecnologia',
  modality: 'Remoto',
  salary: 'R$ 4.000',
  description: 'Descrição atualizada',
  url: 'https://example.org/one',
};

describe('28.3 verificação de vagas externas', () => {
  it('sinaliza ausentes sem encerrar ou alterar candidatura', () => {
    const [job] = syncExternalJobs([old], [], feed, 123);
    expect(job).toMatchObject({
      status: 'Entrevista',
      externalCheck: 'missing',
      externalCheckedAt: 123,
      notes: 'Preservar',
    });
    expect(job.applicationEvents).toBe(old.applicationEvents);
  });

  it('atualiza detalhes somente com opção explícita e preserva histórico', () => {
    const [unchanged] = syncExternalJobs([old], [fresh], feed);
    expect(unchanged.title).toBe('Original');
    const [updated] = syncExternalJobs([old], [fresh], feed, 101, { updateDetails: true });
    expect(updated).toMatchObject({
      title: 'Atualizada',
      status: 'Entrevista',
      notes: 'Preservar',
      externalCheck: 'present',
    });
    expect(updated.applicationPreparation).toBe(old.applicationPreparation);
  });

  it('não altera vagas de outros feeds nem anúncios próprios', () => {
    const manual = { id: 'm', source: 'manual', title: 'Minha vaga' };
    expect(syncExternalJobs([manual], [fresh], feed)[0]).toBe(manual);
  });

  it('gera prévia de alterações, ausências e novas vagas', () => {
    expect(previewExternalSync([old], [fresh], feed)).toMatchObject({
      tracked: 1,
      present: 1,
      missing: 0,
      changed: 1,
      newJobs: 0,
    });
    expect(previewExternalSync([old], [], feed).missing).toBe(1);
  });
});
