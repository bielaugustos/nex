import React from 'react';
import {
  ArrowRight, Target, SlidersHorizontal, NotePencil, Briefcase, LinkSimple,
} from '@phosphor-icons/react';

export const tabs = [
  { name: 'Foco', icon: Target },
  { name: 'Regras', icon: SlidersHorizontal },
  { name: 'Notas', icon: NotePencil },
  { name: 'Vagas', icon: Briefcase },
  { name: 'Links', icon: LinkSimple },
];

export default function BottomNav({ tab, setTab, onAdd, addDisabled = false }) {
  const navRef = React.useRef(null);
  const [edges, setEdges] = React.useState({ start: false, end: true });
  const updateEdges = React.useCallback(() => {
    const el = navRef.current;
    if (!el) return;
    const start = el.scrollLeft > 2;
    const end = el.scrollLeft + el.clientWidth < el.scrollWidth - 2;
    setEdges((current) => (current.start === start && current.end === end ? current : { start, end }));
  }, []);
  React.useEffect(() => {
    updateEdges();
    window.addEventListener('resize', updateEdges);
    return () => window.removeEventListener('resize', updateEdges);
  }, [updateEdges]);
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
    window.scrollTo?.({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="top-nav-shell">
      <div className="top-nav-safe-area" aria-hidden="true" />
      <div className="top-nav-layout">
        <div className="top-nav-actions">
          <button
            className="primary start-play-button focus-play-button top-nav-plus"
            type="button"
            aria-label={`Adicionar em ${tab}`}
            onClick={() => { if (!addDisabled) onAdd?.(tab); }}
          >
          </button>
        </div>
        <nav
          ref={navRef}
          onKeyDown={onKeyDown}
          className="top-nav"
          data-fade-start={edges.start}
          data-fade-end={edges.end}
          onScroll={updateEdges}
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
        <div className="top-nav-scroll-actions">
          <button
            type="button"
            className="cycle-mode-page-next-button"
            aria-label="Mostrar mais itens da navegação"
            title="Mostrar mais itens"
            onClick={() => navRef.current?.scrollBy({ left: 156, behavior: 'smooth' })}
          >
            <ArrowRight size={14} weight="bold" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
