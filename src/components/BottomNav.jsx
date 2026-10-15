import React from 'react';
import { Target, SlidersHorizontal, NotePencil, Briefcase } from '@phosphor-icons/react';

const tabs = [
  { name: 'Foco', icon: Target },
  { name: 'Regras', icon: SlidersHorizontal },
  { name: 'Notas', icon: NotePencil },
  { name: 'Vagas', icon: Briefcase },
];

export default function BottomNav({ tab, setTab }) {
  return (
    <nav className="top-nav">
      {tabs.map(({ name, icon: Icon }) => (
        <button
          key={name}
          className={tab === name ? 'current' : ''}
          onClick={() => setTab(name)}
        >
          <Icon size={19} />
          <span>{name}</span>
        </button>
      ))}
    </nav>
  );
}
