import { describe, expect, it } from 'vitest';
import { clampVolume, normalizeAmbientSettings } from '../ambientAudio.js';

describe('ambiente de concentração', () => {
  it('mantém o ambiente desligado por padrão', () => {
    expect(normalizeAmbientSettings(null)).toEqual({
      profile: 'none',
      volume: 30,
      focusOnly: true,
    });
  });

  it('limita o volume a 0–100', () => {
    expect(clampVolume(-4)).toBe(0);
    expect(clampVolume(500)).toBe(100);
  });

  it('descarta perfis inválidos', () => {
    expect(normalizeAmbientSettings({ profile: 'unknown', volume: 25 }).profile).toBe('none');
  });

  it('aceita os novos perfis de ambiente', () => {
    expect(normalizeAmbientSettings({ profile: 'wind' }).profile).toBe('wind');
    expect(normalizeAmbientSettings({ profile: 'fireplace' }).profile).toBe('fireplace');
    expect(normalizeAmbientSettings({ profile: 'storm' }).profile).toBe('storm');
  });
});
