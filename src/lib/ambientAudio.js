// Sons sintéticos gerados no dispositivo: nenhuma mídia externa ou rede.
export const AMBIENT_PROFILES = Object.freeze([
  { id: 'none', name: 'Silêncio' },
  { id: 'white-noise', name: 'Ruído branco' },
  { id: 'rain', name: 'Chuva suave' },
  { id: 'ocean', name: 'Oceano' },
]);

export function clampVolume(value) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.min(100, Math.max(0, Math.round(number))) : 30;
}

export function normalizeAmbientSettings(value) {
  const input = value && typeof value === 'object' ? value : {};
  return {
    profile: AMBIENT_PROFILES.some((item) => item.id === input.profile) ? input.profile : 'none',
    volume: clampVolume(input.volume ?? 30),
    focusOnly: input.focusOnly !== false,
  };
}

export function createAmbientAudio(AudioContextClass) {
  if (!AudioContextClass) throw new Error('Áudio não suportado neste navegador');

  const context = new AudioContextClass();
  const gain = context.createGain();
  gain.gain.value = 0;
  gain.connect(context.destination);
  const length = Math.max(1, Math.round(context.sampleRate * 3));
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const samples = buffer.getChannelData(0);
  let previous = 0;

  for (let index = 0; index < length; index += 1) {
    const random = Math.random() * 2 - 1;
    previous = (previous + random * 0.07) / 1.07;
    samples[index] = 0.55 * random + 0.45 * previous;
  }

  const source = context.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  const filter = context.createBiquadFilter();
  filter.type = 'lowpass';
  source.connect(filter);
  filter.connect(gain);
  source.start();

  let profile = 'none';
  let volume = 30;
  let audible = false;
  let modulation = null;

  const apply = () => {
    if (modulation) {
      clearInterval(modulation);
      modulation = null;
    }
    filter.frequency.value = profile === 'rain' ? 1800 : profile === 'ocean' ? 500 : 18000;
    const base = audible && profile !== 'none' ? (volume / 100) * 0.18 : 0;
    gain.gain.setTargetAtTime(base, context.currentTime, 0.06);

    if (profile === 'ocean' && audible) {
      modulation = setInterval(() => {
        const wave = 0.35 + (0.65 * (Math.sin(Date.now() / 2200) + 1)) / 2;
        gain.gain.setTargetAtTime(base * wave, context.currentTime, 0.2);
      }, 300);
    }
  };

  return {
    async play(nextProfile, nextVolume) {
      profile = AMBIENT_PROFILES.some((item) => item.id === nextProfile) ? nextProfile : 'none';
      volume = clampVolume(nextVolume);
      audible = true;
      await context.resume();
      apply();
    },
    update(nextProfile, nextVolume) {
      profile = nextProfile;
      volume = clampVolume(nextVolume);
      apply();
    },
    mute() {
      audible = false;
      apply();
    },
    close() {
      if (modulation) clearInterval(modulation);
      source.stop();
      return context.close();
    },
  };
}
