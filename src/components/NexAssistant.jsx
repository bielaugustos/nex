/**
 * NexAssistant.jsx
 * Componente de ajuda com 4 abas: Início · Guias · Dicas · Buscar
 *
 * Uso:
 *   import NexAssistant from './NexAssistant'
 *   <NexAssistant />
 *
 * Dependências:
 *   ./helpKnowledge  (ou ../lib/helpKnowledge – ajuste o caminho)
 *   ./NexAssistant.css
 */

import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  ArrowLeft,
  ArrowsClockwise,
  Cards,
  ChartLineUp,
  Briefcase,
  CaretRight,
  Gear,
  House,
  LinkSimple,
  Lightbulb,
  List,
  ListChecks,
  MagnifyingGlass,
  Wrench,
  X,
} from '@phosphor-icons/react';
import { GlassFocusIcon, GlassRulesIcon, GlassNotesIcon } from './BottomNav.jsx';
import {
  CATEGORY_LABELS,
  ALL_CATEGORIES,
  searchDocs,
  getByCategory,
  getFeatured,
  getGuides,
  getTips,
} from '../lib/helpKnowledge.js';
import {
  createPlanItem,
  localDate,
  parseQuickTask,
  toggleCompleted,
} from '../models/plan.js';
import { useStored } from '../hooks/useStored.js';
import '../styles/nexAssistant.css';

// ─── Types ───────────────────────────────────────────────────────────────────

const CATEGORY_ICON_COMPONENTS = {
  focos: GlassFocusIcon,
  ciclos: ArrowsClockwise,
  regras: GlassRulesIcon,
  carreira: ChartLineUp,
  notas: GlassNotesIcon,
  vagas: Briefcase,
  links: LinkSimple,
  flashcards: Cards,
  config: Wrench,
  geral: Lightbulb,
};

function CategoryIcon({ category, ...props }) {
  const Icon = CATEGORY_ICON_COMPONENTS[category] || Lightbulb;
  const customIcon = category === 'focos' || category === 'regras' || category === 'notas';
  return <Icon {...props} {...(customIcon ? { idPrefix: 'nxa' } : {})} aria-hidden="true" />;
}

const TABS = [
  { id: 'inicio', label: 'Início', icon: House },
  { id: 'tarefas', label: 'Tarefas', icon: ListChecks },
];

// ─── DocCard ─────────────────────────────────────────────────────────────────

function DocCard({ doc, onClick }) {
  return (
    <button
      className="nxa-doc-card"
      onClick={() => onClick(doc)}
      aria-label={doc.title}
    >
      <span className="nxa-doc-card__icon" aria-hidden="true">
        <CategoryIcon category={doc.category} size={20} weight="bold" />
      </span>
      <div className="nxa-doc-card__body">
        <span className="nxa-doc-card__title">{doc.title}</span>
        <span className="nxa-doc-card__summary">{doc.answer[0]}</span>
      </div>
      <CaretRight className="nxa-doc-card__arrow" size={18} weight="bold" aria-hidden="true" />
    </button>
  );
}

// ─── DocDetail ───────────────────────────────────────────────────────────────

function DocDetail({ doc }) {
  return (
    <div className="nxa-detail" role="article">
      <div className="nxa-detail__header">
        <span className="nxa-detail__big-icon" aria-hidden="true">
          <CategoryIcon category={doc.category} size={32} weight="bold" />
        </span>
        <div>
          <span className="nxa-detail__cat-label">
            {CATEGORY_LABELS[doc.category]}
          </span>
          <h2 className="nxa-detail__title">{doc.title}</h2>
        </div>
      </div>

      <div className="nxa-detail__content">
        {doc.answer.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
      </div>

      {doc.sources.length > 0 && (
        <div className="nxa-detail__steps">
          <h3 className="nxa-detail__steps-heading">Referência no código</h3>
          <ol className="nxa-detail__steps-list">
            {doc.sources.map((source) => (
              <li key={source.id}>
                <strong className="nxa-detail__source-file">{source.file}</strong>
                <span className="nxa-detail__source-section">§ {source.section}</span>
                <span className="nxa-detail__source-excerpt">{source.excerpt}</span>
              </li>
            ))}
          </ol>
        </div>
      )}

      {doc.tip && (
        <div className="nxa-detail__tip" role="note">
          <Lightbulb className="nxa-detail__tip-icon" size={16} weight="fill" aria-hidden="true" />
          <span>{doc.tip}</span>
        </div>
      )}

      {doc.keywords.length > 0 && (
        <div className="nxa-detail__tags" aria-label="Tags">
          {doc.keywords.map((tag) => (
            <span key={tag} className="nxa-detail__tag">#{tag}</span>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Tab: Início ──────────────────────────────────────────────────────────────

function TabInicio({ onSelect, activeCategory, onCategoryChange }) {
  const featured = getFeatured();
  const guides = getGuides();
  const settings = getByCategory('config');

  if (activeCategory !== null) {
    const catDocs = getByCategory(activeCategory);
    return (
      <div className="nxa-tab nxa-tab--category">
        {catDocs.length === 0 ? (
          <p className="nxa-empty-msg">Sem artigos nesta categoria ainda.</p>
        ) : (
          <div className="nxa-doc-list">
            {catDocs.map((doc) => (
              <DocCard key={doc.id} doc={doc} onClick={onSelect} />
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="nxa-tab">
      <TabBuscar onSelect={onSelect} autoFocus={false} />

      <section className="nxa-section">
        <h3 className="nxa-section__label">Destaques</h3>
        <div className="nxa-doc-list">
          {featured.map((doc) => (
            <DocCard key={doc.id} doc={doc} onClick={onSelect} />
          ))}
        </div>
      </section>

      <section className="nxa-section">
        <h3 className="nxa-section__label">Explorar por categoria</h3>
        <div className="nxa-cat-grid">
          {ALL_CATEGORIES.map((cat) => (
            <button
              key={cat}
              className="nxa-cat-btn"
              onClick={() => onCategoryChange(cat)}
            >
              <span className="nxa-cat-btn__icon" aria-hidden="true">
                <CategoryIcon category={cat} size={20} weight="bold" />
              </span>
              <span className="nxa-cat-btn__label">{CATEGORY_LABELS[cat]}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="nxa-section">
        <h3 className="nxa-section__label">Tutoriais</h3>
        <div className="nxa-doc-list">
          {guides.map((doc) => (
            <DocCard key={doc.id} doc={doc} onClick={onSelect} />
          ))}
        </div>
      </section>

      <section className="nxa-section">
        <h3 className="nxa-section__label">Ajustes</h3>
        <div className="nxa-doc-list">
          {settings.map((doc) => (
            <DocCard key={doc.id} doc={doc} onClick={onSelect} />
          ))}
        </div>
      </section>
    </div>
  );
}

// ─── Tab: Guias ───────────────────────────────────────────────────────────────

function TabGuias({ onSelect }) {
  const guides = getGuides();
  return (
    <div className="nxa-tab">
      <p className="nxa-tab-desc">
        Tutoriais passo a passo para cada funcionalidade do Nexo.
      </p>
      <div className="nxa-doc-list">
        {guides.map((doc) => (
          <DocCard key={doc.id} doc={doc} onClick={onSelect} />
        ))}
      </div>
    </div>
  );
}

// ─── Tab: Dicas ───────────────────────────────────────────────────────────────

function TabDicas({ onSelect }) {
  const tips = getTips();
  return (
    <div className="nxa-tab">
      <p className="nxa-tab-desc">
        Dicas pro para tirar o máximo do Nexo.
      </p>
      <div className="nxa-tips-list">
        {tips.map((doc) => (
          <div key={doc.id} className="nxa-tip-card">
            <div className="nxa-tip-card__header">
              <CategoryIcon className="nxa-tip-card__cat-icon" category={doc.category} size={17} weight="bold" />
              <span className="nxa-tip-card__title">{doc.title}</span>
            </div>
            <p className="nxa-tip-card__tip">
              <Lightbulb size={14} weight="fill" aria-hidden="true" />
              {doc.tip}
            </p>
            <button
              className="nxa-tip-card__link"
              onClick={() => onSelect(doc)}
            >
              ver guia completo →
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Tab: Buscar ──────────────────────────────────────────────────────────────

const QUICK_SUGGESTIONS = ['focos', 'ciclos', 'regras', 'flashcards', 'colecao', 'backup'];

function TabBuscar({ onSelect, autoFocus = true }) {
  const [query, setQuery]       = useState('');
  const [results, setResults]   = useState([]);
  const [hasSearched, setHasSearched] = useState(false);
  const inputRef = useRef(null);

  // Auto-focus search input when tab mounts
  useEffect(() => {
    if (autoFocus) inputRef.current?.focus();
  }, [autoFocus]);

  const runSearch = useCallback((value) => {
    const trimmed = value.trim();
    if (trimmed.length >= 2) {
      setResults(searchDocs(trimmed));
      setHasSearched(true);
    } else {
      setResults([]);
      setHasSearched(false);
    }
  }, []);

  function handleChange(e) {
    const val = e.target.value;
    setQuery(val);
    runSearch(val);
  }

  function handleSuggestion(s) {
    setQuery(s);
    setResults(searchDocs(s));
    setHasSearched(true);
  }

  function handleClear() {
    setQuery('');
    setResults([]);
    setHasSearched(false);
    inputRef.current?.focus();
  }

  return (
    <div className="nxa-tab">
      {/* Search bar */}
      <div className="nxa-search-bar" role="search">
        <MagnifyingGlass className="nxa-search-bar__icon" size={17} aria-hidden="true" />
        <input
          ref={inputRef}
          className="nxa-search-bar__input"
          type="search"
          placeholder="buscar ajuda..."
          value={query}
          onChange={handleChange}
          autoComplete="off"
          spellCheck={false}
          aria-label="Buscar na documentação"
        />
        {query && (
          <button
            className="nxa-search-bar__clear"
            onClick={handleClear}
            aria-label="Limpar busca"
          >
            <X size={14} weight="bold" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Estado: sem busca */}
      {!hasSearched && (
        <div className="nxa-search-idle">
          <p className="nxa-search-idle__hint">
            Digite pelo menos 2 caracteres para buscar
          </p>
          <div className="nxa-search-chips" role="group" aria-label="Sugestões rápidas">
            {QUICK_SUGGESTIONS.map((s) => (
              <button
                key={s}
                className="nxa-search-chip"
                onClick={() => handleSuggestion(s)}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Estado: sem resultados */}
      {hasSearched && results.length === 0 && (
        <p className="nxa-search-empty">
          Nenhum resultado para "<strong>{query}</strong>"
        </p>
      )}

      {/* Resultados */}
      {results.length > 0 && (
        <>
          <p className="nxa-search-count">
            {results.length} resultado{results.length !== 1 ? 's' : ''}
          </p>
          <div className="nxa-doc-list">
            {results.map((doc) => (
              <DocCard key={doc.id} doc={doc} onClick={onSelect} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function TabAjustes({ onSelect }) {
  const docs = getByCategory('config');
  return (
    <div className="nxa-tab">
      <p className="nxa-tab-desc">
        Ajustes e recursos para administrar o Nexo.
      </p>
      <div className="nxa-doc-list">
        {docs.map((doc) => (
          <DocCard key={doc.id} doc={doc} onClick={onSelect} />
        ))}
      </div>
    </div>
  );
}

function TabTarefas() {
  const [planItems, setPlanItems] = useStored('plan-items', []);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const quickPreview = parseQuickTask(draft, localDate());

  function handleSubmit(event) {
    event.preventDefault();
    const parsed = parseQuickTask(draft, localDate());
    if (!parsed.title) {
      setError('Digite o nome da tarefa.');
      return;
    }
    setPlanItems((items) => {
      return [...(Array.isArray(items) ? items : []), createPlanItem({
        ...parsed,
        priority: 'baixa',
      })];
    });
    setDraft('');
    setError('');
  }

  return (
    <div className="nxa-tab nxa-tasks-tab">
      <h2 className="nxa-tasks-tab__title">criar tarefa</h2>
      <form className="nxa-tasks-tab__form" onSubmit={handleSubmit}>
        <input
          type="text"
          value={draft}
          placeholder="digite o nome da tarefa"
          aria-label="Nova tarefa"
          onChange={(event) => setDraft(event.target.value)}
        />
        <span
          className="nxa-tasks-tab__underline"
          aria-hidden="true"
          style={{ width: draft.trim() ? `${Math.max(7, draft.length * 7)}px` : 0 }}
        />
        <button type="submit" className="cycle-new-button">nova tarefa</button>
      </form>
      {draft.trim() && (
        <div className="nxa-tasks-tab__tags" aria-label="Interpretação da tarefa">
          <span>{new Date(`${quickPreview.date}T12:00:00`).toLocaleDateString('pt-BR', {
            weekday: 'short',
            day: 'numeric',
            month: 'short',
          })}</span>
          <span>baixa</span>
        </div>
      )}
      {error && <p className="nxa-tasks-tab__error" role="alert">{error}</p>}
      {planItems.length === 0 ? (
        <p className="nxa-tasks-tab__empty">
          nenhuma tarefa criada, experimente "criar tarefa estudar react amanhã".
        </p>
      ) : (
        <ul className="nxa-tasks-tab__list">
          {planItems.map((item) => (
            <li key={item.id} className={item.completed ? 'is-completed' : ''}>
              <button
                type="button"
                className={`nexo-planner-check${item.completed ? ' is-completed' : ''}`}
                role="checkbox"
                aria-checked={Boolean(item.completed)}
                onClick={() => setPlanItems((items) => toggleCompleted(items, item.id))}
                aria-label={`${item.completed ? 'Reabrir' : 'Concluir'} ${item.title}`}
              >
                {item.completed && <span className="nexo-planner-check-dot" aria-hidden="true" />}
              </button>
              <span>{item.title}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// ─── NexAssistant (main) ──────────────────────────────────────────────────────

export function NexAssistant() {
  const [activeTab, setActiveTab]     = useState('inicio');
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [activeCategory, setActiveCategory] = useState(null);

  function handleSelectDoc(doc) {
    setSelectedDoc(doc);
  }

  function handleBackFromDetail() {
    setSelectedDoc(null);
  }

  function handleTabChange(id) {
    setActiveTab(id);
    setSelectedDoc(null);  // fechar detail ao trocar de aba
    setActiveCategory(null);
  }

  const hasHeaderBack = Boolean(selectedDoc || activeCategory);

  return (
    <div className="nxa-root">
      {/* Header */}
      <header className="nxa-header">
        {hasHeaderBack && (
          <button
            type="button"
            className="nxa-header__back nxa-back-btn"
            onClick={selectedDoc ? handleBackFromDetail : () => setActiveCategory(null)}
            aria-label="Voltar"
            title="Voltar"
          >
            <ArrowLeft size={15} weight="bold" aria-hidden="true" />
          </button>
        )}
        <div className="nxa-header__content">
          <h1 className="nxa-header__title">todo seu</h1>
          <p className="nxa-header__subtitle">Ajuda &amp; documentação</p>
        </div>
      </header>

      {/* Detail view (sobrepõe abas) */}
      {selectedDoc ? (
        <div className="nxa-content">
          <DocDetail doc={selectedDoc} />
        </div>
      ) : (
        <>
          {/* Tab nav */}
          <nav className="nxa-tabs" role="tablist" aria-label="Seções de ajuda">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                role="tab"
                aria-selected={activeTab === tab.id}
                aria-controls={`nxa-panel-${tab.id}`}
                className={[
                  'nxa-tabs__btn',
                  activeTab === tab.id ? 'nxa-tabs__btn--active' : '',
                ].join(' ').trim()}
                onClick={() => handleTabChange(tab.id)}
              >
                <tab.icon className="nxa-tabs__icon" size={16} weight={activeTab === tab.id ? 'fill' : 'regular'} aria-hidden="true" />
                <span className="nxa-tabs__label">{tab.label}</span>
              </button>
            ))}
          </nav>

          {/* Tab panels */}
          <div
            id={`nxa-panel-${activeTab}`}
            className="nxa-content"
            role="tabpanel"
            aria-label={TABS.find((t) => t.id === activeTab)?.label}
          >
            {activeTab === 'inicio' && (
              <TabInicio
                onSelect={handleSelectDoc}
                activeCategory={activeCategory}
                onCategoryChange={setActiveCategory}
              />
            )}
            {activeTab === 'guias'  && <TabGuias  onSelect={handleSelectDoc} />}
            {activeTab === 'dicas'  && <TabDicas  onSelect={handleSelectDoc} />}
            {activeTab === 'buscar' && <TabBuscar onSelect={handleSelectDoc} />}
            {activeTab === 'tarefas' && <TabTarefas />}
            {activeTab === 'ajustes' && <TabAjustes onSelect={handleSelectDoc} />}
          </div>
        </>
      )}
    </div>
  );
}

export default NexAssistant;
