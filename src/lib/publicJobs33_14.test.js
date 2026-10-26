import { describe, expect, it } from 'vitest';
import { mapPublicPost33_14 } from './publicJobs33_14.mjs';

const row = {
  id: '3ddc30ad-177f-48a6-8a2d-f6da41ce8e81',
  title: 'Suporte',
  company_name: 'Exemplo',
  location_label: 'Brasil',
  area: 'Tecnologia',
  modality: 'Remoto',
  contract_type: 'CLT',
  salary: 'R$ 4.500',
  description: 'Descrição da oportunidade',
  visibility: 'published',
  moderation_status: 'approved',
};

describe('publicJobs33_14', () => {
  it('preserves area and modality from an approved public announcement', () => {
    const post = mapPublicPost33_14(row);

    expect(post.area).toBe('Tecnologia');
    expect(post.modality).toBe('Remoto');
    expect(post.contractType).toBe('CLT');
    expect(post.salary).toBe('R$ 4.500');
  });
});
