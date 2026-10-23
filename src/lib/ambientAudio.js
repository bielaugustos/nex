// Sons sintéticos gerados no dispositivo: nenhuma mídia externa ou rede.
export const AMBIENT_PROFILES = Object.freeze([
  { id: 'none', name: 'Silêncio' },
  { id: 'white-noise', name: 'Ruído branco' },
  { id: 'rain', name: 'Chuva suave' },
  { id: 'ocean', name: 'Oceano' },
  { id: 'wind', name: 'Vento' },
  { id: 'fireplace', name: 'Lareira' },
  { id: 'storm', name: 'Tempestade' },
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
  const panner = context.createPanner();
  panner.panningModel = 'HRTF';
  panner.distanceModel = 'inverse';
  panner.positionX.value = 0;
  panner.positionY.value = 0;
  panner.positionZ.value = -1;
  const reverb = context.createConvolver();
  const reverbLength = Math.max(1, Math.round(context.sampleRate * 1.8));
  const reverbBuffer = context.createBuffer(2, reverbLength, context.sampleRate);
  for (let channel = 0; channel < reverbBuffer.numberOfChannels; channel += 1) {
    const impulse = reverbBuffer.getChannelData(channel);
    for (let index = 0; index < reverbLength; index += 1) {
      const decay = (1 - index / reverbLength) ** 2.4;
      impulse[index] = (Math.random() * 2 - 1) * decay;
    }
  }
  reverb.buffer = reverbBuffer;
  reverb.connect(gain);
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
  filter.connect(panner);
  panner.connect(reverb);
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
    filter.type = profile === 'fireplace' ? 'bandpass' : 'lowpass';
    filter.frequency.value = profile === 'rain'
      ? 1800
      : profile === 'ocean'
        ? 500
        : profile === 'wind'
          ? 700
          : profile === 'fireplace'
            ? 1200
            : profile === 'storm'
              ? 900
              : 18000;
    const base = audible && profile !== 'none' ? (volume / 100) * 0.18 : 0;
    gain.gain.setTargetAtTime(base, context.currentTime, 0.06);

    if ((profile === 'ocean' || profile === 'wind' || profile === 'storm') && audible) {
      modulation = setInterval(() => {
        const cycle = profile === 'wind' ? 3200 : profile === 'storm' ? 1400 : 2200;
        const minimum = profile === 'storm' ? 0.2 : 0.35;
        const wave = minimum + ((1 - minimum) * (Math.sin(Date.now() / cycle) + 1)) / 2;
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
    resume() {
      return context.resume();
    },
    close() {
      if (modulation) clearInterval(modulation);
      source.stop();
      return context.close();
    },
  };
}
