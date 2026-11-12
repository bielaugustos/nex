import React from 'react';
import { Target, SlidersHorizontal, NotePencil, Briefcase, LinkSimple } from '@phosphor-icons/react';

export const tabs = [
  { name: 'Foco', icon: Target },
  { name: 'Regras', icon: SlidersHorizontal },
  { name: 'Notas', icon: NotePencil },
  { name: 'Vagas', icon: Briefcase },
  { name: 'Links', icon: LinkSimple },
];

export default function BottomNav({ tab, setTab }) {
  const onKeyDown = (event) => {
    if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return;
    const buttons = [...event.currentTarget.querySelectorAll('button:not(:disabled)')];
    const currentIndex = buttons.indexOf(document.activeElement);
    if (!buttons.length || currentIndex === -1) return;
    event.preventDefault();
    const nextIndex = event.key === 'Home' ? 0
      : event.key === 'End' ? buttons.length - 1
      : (currentIndex + (event.key === 'ArrowRight' ? 1 : -1) + buttons.length) % buttons.length;
    buttons[nextIndex].focus();
  };

  return (
    <div className="top-nav-shell">
      <div className="top-nav-safe-area" aria-hidden="true" />
      <nav onKeyDown={onKeyDown} className="top-nav" aria-label="Navegação principal">
        {tabs.map(({ name, icon: Icon }) => (
          <button
            key={name}
            className={tab === name ? 'current' : ''}
            type="button"
            aria-current={tab === name ? 'page' : undefined}
            onClick={() => setTab(name)}
          >
            <Icon size={19} aria-hidden="true" />
            <span>{name.toLocaleLowerCase('pt-BR')}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
