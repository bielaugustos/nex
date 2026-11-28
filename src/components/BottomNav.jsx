import React from 'react';
import {
  CaretLeft, CaretRight, Target, SlidersHorizontal, NotePencil, Briefcase, LinkSimple,
} from '@phosphor-icons/react';



export function GlassFocusIcon({ idPrefix = 'top-nav' }) {
  return (
    <span className="top-nav-glass-icon top-nav-glass-focus-icon" aria-hidden="true">
      <svg viewBox="0 0 100 100" focusable="false">
        <defs>
          <radialGradient           id={`${idPrefix}-glass-focus-bg`} cx="30%" cy="14%" r="85%">
            <stop offset="0" stopColor="#ffceb1" />
            <stop offset=".5" stopColor="#ff845f" />
            <stop offset="1" stopColor="#ed4e44" />
          </radialGradient>
        </defs>
        <circle cx="50" cy="52" r="34" fill="url(#top-nav-glass-focus-bg)" />
        <circle cx="50" cy="52" r="25" fill="none" stroke="#fff" strokeWidth="6" strokeDasharray="122 36" strokeLinecap="round" transform="rotate(-90 50 52)" />
        <path d="M46 41 L63 52 L46 63 Z" fill="#fffaf5" />
      </svg>
    </span>
  );
}
export function GlassRulesIcon({ idPrefix = 'top-nav' }) {
  return (
    <span className="top-nav-glass-icon top-nav-glass-rules-icon" aria-hidden="true">
      <svg viewBox="0 0 100 100" focusable="false">
        <defs>
          <radialGradient           id={`${idPrefix}-glass-rules-bg`} cx="30%" cy="14%" r="85%">
            <stop offset="0" stopColor="#c7ff75" />
            <stop offset=".5" stopColor="#8fff00" />
            <stop offset="1" stopColor="#4fc900" />
          </radialGradient>
        </defs>
        <rect x="18" y="16" width="64" height="70" rx="15" fill="url(#top-nav-glass-rules-bg)" />
        <path d="M30 39 L39 48 L55 30 M30 66 L39 74 L55 57" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M62 37 H72 M62 65 H72" stroke="#f4ffe8" strokeWidth="4" strokeLinecap="round" />
      </svg>
    </span>
  );
}

export function GlassNotesIcon() {
  return (
    <span className="top-nav-glass-icon top-nav-glass-notes-icon" aria-hidden="true">
      <svg viewBox="0 0 100 100" focusable="false">
        <path d="M24 13 H68 L82 29 V82 Q82 88 75 88 H24 Q18 88 18 82 V20 Q18 13 24 13Z" fill="#fff0c7" stroke="#fff" strokeWidth="2" />
        <path d="M68 13 V28 H82" fill="#ffe3b5" stroke="#e4b884" strokeWidth="1.5" />
        <path d="M31 44 H67 M31 55 H63 M31 66 H54" stroke="#c79564" strokeWidth="5" strokeLinecap="round" />
        <path d="M69 59 L83 73 L62 88 L54 89 L56 81Z" fill="#b583ff" stroke="#fff" strokeWidth="1.2" />
      </svg>
    </span>
  );
}

export function GlassGamesIcon({ idPrefix = 'top-nav' }) {
  return (
    <span className="top-nav-glass-icon top-nav-glass-games-icon" aria-hidden="true">
      <svg viewBox="0 0 100 100" focusable="false">
        <defs>
          <radialGradient id={`${idPrefix}-glass-games-bg`} cx="30%" cy="14%" r="85%">
            <stop offset="0" stopColor="#b4f0ff" />
            <stop offset=".5" stopColor="#7c3aed" />
            <stop offset="1" stopColor="#4c1d95" />
          </radialGradient>
        </defs>
        <rect x="12" y="30" width="76" height="44" rx="14" fill={`url(#${idPrefix}-glass-games-bg)`} />
        <path d="M34 52 H46 M40 46 V58" stroke="#fff" strokeWidth="6" strokeLinecap="round" />
        <circle cx="63" cy="48" r="4" fill="#fff" />
        <circle cx="72" cy="56" r="4" fill="#fff" />
      </svg>
    </span>
  );
}

function GlassJobsIcon() {
  return (
    <span className="top-nav-glass-icon top-nav-glass-jobs-icon" aria-hidden="true">
      <svg viewBox="0 0 100 100" focusable="false">
        <rect x="14" y="35" width="72" height="47" rx="10" fill="#f4fff9" stroke="#fff" strokeWidth="2" />
        <path d="M34 35 V27 Q34 21 40 21 H60 Q66 21 66 27 V35" fill="none" stroke="#fcfff9" strokeWidth="7" />
        <path d="M15 46 Q50 68 85 46" fill="none" stroke="#b3c0c0" strokeWidth="2.8" />
        <rect x="43" y="54" width="14" height="12" rx="3" fill="#8f9b9b" />
      </svg>
    </span>
  );
}

export function GlassLinksIcon() {
  return (
    <span className="top-nav-glass-icon top-nav-glass-links-icon" aria-hidden="true">
      <svg viewBox="0 0 100 100" focusable="false">
        <circle cx="45" cy="42" r="23" stroke="#fff" strokeWidth="12" fill="none" />
        <circle cx="45" cy="42" r="21" stroke="#c1d5e2" strokeWidth="3" fill="none" />
        <path d="M63 61 L84 83" stroke="#eaf8fc" strokeWidth="13" strokeLinecap="round" />
      </svg>
    </span>
  );
}

// 2. Adiciona no array tabs (linha 82)
export const tabs = [
  { name: 'Foco',   icon: Target,            glass: 'focus' },
  { name: 'Regras', label: 'Avisos', icon: SlidersHorizontal,  glass: 'rules' },
  { name: 'Notas',  icon: NotePencil,         glass: 'notes' },
  { name: 'Vagas',  icon: Briefcase,          glass: 'jobs'  },
  { name: 'Links',  icon: LinkSimple,         glass: 'links' },
  { name: 'gems',   icon: null,               glass: 'games' },
];

export default function BottomNav({
  tab, setTab, onAdd, addDisabled = false, focusOrganizationView = '', onFocusBack,
  flashcardDeckOpen = false, onFlashcardDeckBack,
  linksSettingsOpen = false, onLinksSettingsBack, linksInboxOpen = false, onLinksInboxBack,
  linksCollectionOpen = false, onLinksCollectionBack, onAssistantOpen, assistantMuted = false,
  notesEditorOpen = false, onNotesEditorBack,
  pagesEditorOpen = false, pagesEditorSourceTab = 'Foco', onPagesEditorBack,
}) {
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
  const isFocusSubpage = tab === 'Foco'
    && ['today', 'week', 'priority', 'recurring', 'completed', 'reminders'].includes(focusOrganizationView);
  const isFlashcardDeck = tab === 'Regras' && flashcardDeckOpen;
  const isLinksSettings = tab === 'Links' && linksSettingsOpen;
  const isLinksInbox = tab === 'Links' && linksInboxOpen;
  const isLinksCollection = tab === 'Links' && linksCollectionOpen;
  const isNotesEditor = tab === 'Notas' && notesEditorOpen;
  const isPagesEditor = pagesEditorOpen;

  return (
    <div className="top-nav-shell">
      <div className="top-nav-safe-area" aria-hidden="true" />
      <div className="top-nav-layout">
        <div className="top-nav-actions">
          <button
            className={isFocusSubpage || isFlashcardDeck || isLinksSettings || isLinksInbox || isLinksCollection || isNotesEditor || isPagesEditor
              ? 'cycle-mode-page-next-button top-nav-back is-back'
              : `primary start-play-button focus-play-button top-nav-plus${assistantMuted ? ' is-muted' : ''}`}
            aria-disabled={assistantMuted && !isFocusSubpage ? 'true' : undefined}
            type="button"
            aria-label={isPagesEditor ? `Voltar para ${pagesEditorSourceTab === 'Notas' ? 'notas' : 'foco'}` : isNotesEditor ? 'Voltar para notas' : isFocusSubpage ? 'Voltar para foco' : isFlashcardDeck ? 'Voltar para decks' : isLinksSettings || isLinksInbox || isLinksCollection ? 'Voltar para links' : assistantMuted ? 'Assistente indisponível durante a introdução' : 'Abrir ajuda do Nexo'}
            title={isPagesEditor ? `Voltar para ${pagesEditorSourceTab === 'Notas' ? 'notas' : 'foco'}` : isNotesEditor ? 'Voltar para notas' : isFocusSubpage ? 'Voltar para foco' : isFlashcardDeck ? 'Voltar para decks' : isLinksSettings || isLinksInbox || isLinksCollection ? 'Voltar para links' : assistantMuted ? 'Disponível após a introdução' : 'Ajuda do Nexo'}
            onClick={() => {
              if (isPagesEditor) {
                onPagesEditorBack?.();
                return;
              }
              if (isNotesEditor) {
                onNotesEditorBack?.();
                return;
              }
              if (isFocusSubpage) {
                onFocusBack?.();
                return;
              }
              if (isFlashcardDeck) {
                onFlashcardDeckBack?.();
                return;
              }
              if (isLinksSettings) {
                onLinksSettingsBack?.();
                return;
              }
              if (isLinksInbox) {
                onLinksInboxBack?.();
                return;
              }
              if (isLinksCollection) {
                onLinksCollectionBack?.();
                return;
              }
              if (assistantMuted) return;
              onAssistantOpen?.();
            }}
          >
            {(isFocusSubpage || isFlashcardDeck || isLinksSettings || isLinksInbox || isLinksCollection || isNotesEditor || isPagesEditor) ? (
              <CaretLeft size={14} weight="bold" aria-hidden="true" />
            ) : (
              <img className="nex-assistant-nav-logo" src="/logo.svg" alt="" aria-hidden="true" />
            )}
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
          {tabs.map(({ name, label = name, icon: Icon, glass }) => (
            <button
              key={name}
              className={`nav-item${tab === name ? ' current' : ''}${glass ? ` glass-${glass}-nav-item` : ''}`}
              type="button"
              aria-current={tab === name ? 'page' : undefined}
              onClick={() => navigate(name)}
            >
              <span className="top-nav-indicator">
                {glass === 'focus' ? <GlassFocusIcon /> : glass === 'rules' ? <GlassRulesIcon />
                  : glass === 'notes' ? <GlassNotesIcon /> : glass === 'jobs' ? <GlassJobsIcon />
                    : glass === 'links' ? <GlassLinksIcon /> : glass === 'games' ? <GlassGamesIcon /> : (
                  <Icon
                    size={20}
                    weight={tab === name && name !== 'Links' ? 'fill' : 'regular'}
                    aria-hidden="true"
                  />
                )}
                <span className={`top-nav-label nav-label${glass ? ` glass-${glass}-nav-label` : ''}`}>{label}</span>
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
            <CaretRight size={14} weight="bold" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
