import { describe, expect, it } from 'vitest';
import { summarizeJobText } from '../jobText.js';

describe('resumo local de vaga por texto', () => {
  it('extrai campos conhecidos sem conexão externa', () => {
    const result = summarizeJobText(
      'Desenvolvedor Front-End\nEmpresa: Exemplo\nLocal: Remoto\nModalidade: Remoto\nSalário: R$ 4.500',
    );
    expect(result).toMatchObject({
      title: 'Desenvolvedor Front-End',
      company: 'Exemplo',
      location: 'Remoto',
      modality: 'Remoto',
      salary: 'R$ 4.500',
    });
  });

  it('exige cargo e empresa para evitar criar registros incompletos', () => {
    expect(() => summarizeJobText('Uma oportunidade interessante em tecnologia.')).toThrow();
  });
});
