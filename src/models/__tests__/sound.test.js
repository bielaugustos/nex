import { describe, it, expect } from 'vitest';
import { ambientSounds, createCustomSound } from '../sound.js';

describe('ambientSounds', () => {
  it('tem 9 opções de som predefinidas', () => {
    expect(ambientSounds).toHaveLength(9);
  });

  it('inclui opção de silêncio', () => {
    const none = ambientSounds.find((s) => s.id === 'none');
    expect(none).toBeDefined();
    expect(none.name).toBe('Silêncio');
    expect(none.icon).toBe('SpeakerSimpleX');
  });

  it('todas as opções têm id, name e icon', () => {
    ambientSounds.forEach((s) => {
      expect(s.id).toBeTruthy();
      expect(s.name).toBeTruthy();
      expect(s.icon).toBeTruthy();
    });
  });
});

describe('createCustomSound', () => {
  it('cria um som personalizado válido', () => {
    const sound = createCustomSound('Chuva de Verão');
    expect(sound.name).toBe('Chuva de Verão');
    expect(sound.icon).toBe('NotePencil');
    expect(sound.id).toMatch(/^custom-\d+$/);
  });

  it('lança erro quando nome é omitido', () => {
    expect(() => createCustomSound('')).toThrow('Custom sound requires a name');
  });

  it('lança erro quando nome é apenas espaços', () => {
    expect(() => createCustomSound('   ')).toThrow('Custom sound requires a name');
  });
});
