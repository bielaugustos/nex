export const ambientSounds = [
  { id: 'none', name: 'Silêncio', icon: 'SpeakerSimpleX' },
  { id: 'white-noise', name: 'Ruído Branco', icon: 'Waveform' },
  { id: 'rain', name: 'Chuva', icon: 'CloudRain' },
  { id: 'ocean', name: 'Oceano', icon: 'Drop' },
  { id: 'forest', name: 'Floresta', icon: 'Tree' },
  { id: 'coffee', name: 'Café', icon: 'Coffee' },
  { id: 'wind', name: 'Vento', icon: 'Wind' },
  { id: 'fireplace', name: 'Lareira', icon: 'Fire' },
  { id: 'storm', name: 'Tempestade', icon: 'CloudLightning' },
];

export const iconMap = {
  SpeakerSimpleX: 'SpeakerSimpleX',
  CloudRain: 'CloudRain',
  Drop: 'Drop',
  Tree: 'Tree',
  Waveform: 'Waveform',
  Coffee: 'Coffee',
  Wind: 'Wind',
  Fire: 'Fire',
  CloudLightning: 'CloudLightning',
  NotePencil: 'NotePencil',
  Gear: 'Gear',
};

export function createCustomSound(name) {
  if (!name || typeof name !== 'string' || !name.trim()) {
    throw new Error('Custom sound requires a name');
  }
  return {
    id: 'custom-' + Date.now(),
    name: name.trim(),
    icon: 'NotePencil',
  };
}
