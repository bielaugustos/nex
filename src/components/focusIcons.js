import {
  BookOpen,
  Brain,
  Coffee,
  Code,
  Compass,
  Lightbulb,
  Palette,
  Target,
} from '@phosphor-icons/react';

export const focusIconOptions = [
  { name: 'target', label: 'Alvo', Icon: Target },
  { name: 'book', label: 'Livro', Icon: BookOpen },
  { name: 'brain', label: 'Cérebro', Icon: Brain },
  { name: 'coffee', label: 'Café', Icon: Coffee },
  { name: 'code', label: 'Código', Icon: Code },
  { name: 'compass', label: 'Bússola', Icon: Compass },
  { name: 'bulb', label: 'Ideia', Icon: Lightbulb },
  { name: 'palette', label: 'Paleta', Icon: Palette },
];

export const focusIcons = Object.fromEntries(
  focusIconOptions.map(({ name, Icon }) => [name, Icon]),
);
