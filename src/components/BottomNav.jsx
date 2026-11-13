import React from 'react';
import {
  Target, SlidersHorizontal, NotePencil, Briefcase, LinkSimple, Plus,
} from '@phosphor-icons/react';

export const tabs = [
  { name: 'Foco', icon: Target },
  { name: 'Regras', icon: SlidersHorizontal },
  { name: 'Notas', icon: NotePencil },
  { name: 'Vagas', icon: Briefcase },
  { name: 'Links', icon: LinkSimple },
];

export default function BottomNav({ tab, setTab, onAdd }) {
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

  const navigate = (name) => {
    setTab(name);
  };

  return (
    <div className="top-nav-shell">
      <div className="top-nav-safe-area" aria-hidden="true" />
      <div className="top-nav-layout">
        <nav
          onKeyDown={onKeyDown}
          className="top-nav"
          style={{ '--active-index': tabs.findIndex(({ name }) => name === tab) }}
          aria-label="Navegação principal"
        >
          {tabs.map(({ name, icon: Icon }) => (
            <button
              key={name}
              className={`nav-item${tab === name ? ' current' : ''}`}
              type="button"
              aria-current={tab === name ? 'page' : undefined}
              onClick={() => navigate(name)}
            >
              <span className="top-nav-indicator">
                <Icon
                  size={20}
                  weight={tab === name && name !== 'Links' ? 'fill' : 'regular'}
                  aria-hidden="true"
                />
                <span className="top-nav-label nav-label">{name}</span>
              </span>
            </button>
          ))}
        </nav>
        <div className="top-nav-actions">
          <button
            className="primary start-play-button focus-play-button top-nav-plus"
            type="button"
            aria-label={`Adicionar em ${tab}`}
            onClick={() => onAdd?.(tab)}
          >
            <Plus size={24} />
          </button>
        </div>
      </div>
    </div>
  );
}
