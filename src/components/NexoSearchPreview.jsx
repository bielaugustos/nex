import React from 'react';
import { MagnifyingGlass, X } from '@phosphor-icons/react';
import '../styles/nexoSearchPreview.css';

const DEMO_RECORDS = [
  {
    id: 'focus-1',
    section: 'Foco',
    title: 'Planejar a semana',
    excerpt: 'Revisar prioridades e separar os blocos de foco da próxima semana.',
    updatedAt: '2026-10-30T09:00:00.000Z',
  },
  {
    id: 'rule-1',
    section: 'Regras',
    title: 'Pausa depois de 50 minutos',
    excerpt: 'Sugerir uma pausa curta depois de um bloco de foco completo.',
    updatedAt: '2026-10-29T18:30:00.000Z',
  },
  {
    id: 'note-1',
    section: 'Notas',
    title: 'Ideias para o projeto Nex',
    excerpt: 'Manter a busca rápida, local e útil mesmo sem conexão.',
    updatedAt: '2026-10-28T14:15:00.000Z',
  },
  {
    id: 'focus-2',
    section: 'Foco',
    title: 'Revisar relatório mensal',
    excerpt: 'Conferir os dados antes da reunião de sexta-feira.',
    updatedAt: '2026-10-27T11:00:00.000Z',
  },
];

const FILTERS = ['Tudo', 'Foco', 'Regras', 'Notas'];

function normalize(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR')
    .trim();
}

function rankRecord(record, query) {
  const title = normalize(record.title);
  const excerpt = normalize(record.excerpt);
  const words = query.split(/\s+/).filter(Boolean);

  if (title === query) return 0;
  if (title.startsWith(query)) return 1;
  if (words.every((word) => title.split(/\s+/).includes(word))) return 2;
  if (title.includes(query)) return 2;
  if (excerpt.includes(query) || words.every((word) => `${title} ${excerpt}`.includes(word))) return 3;
  return null;
}

function searchRecords(records, query, filter) {
  const normalizedQuery = normalize(query);
  return records
    .filter((record) => filter === 'Tudo' || record.section === filter)
    .map((record, index) => ({
      record,
      index,
      rank: normalizedQuery ? rankRecord(record, normalizedQuery) : null,
    }))
    .filter(({ rank }) => !normalizedQuery || rank !== null)
    .sort((left, right) => {
      if (normalizedQuery && left.rank !== right.rank) return left.rank - right.rank;
      const recency = new Date(right.record.updatedAt) - new Date(left.record.updatedAt);
      return recency || left.index - right.index;
    })
    .map(({ record }) => record);
}

export default function NexoSearchPreview({ records = DEMO_RECORDS }) {
  const inputRef = React.useRef(null);
  const [query, setQuery] = React.useState('');
  const [filter, setFilter] = React.useState('Tudo');
  const [isSearching, setIsSearching] = React.useState(false);

  React.useEffect(() => {
    const onKeyDown = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        inputRef.current?.focus();
        requestAnimationFrame(() => inputRef.current?.scrollIntoView({ block: 'start' }));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  React.useEffect(() => {
    if (!query.trim()) {
      setIsSearching(false);
      return undefined;
    }
    setIsSearching(true);
    const timer = window.setTimeout(() => setIsSearching(false), 180);
    return () => window.clearTimeout(timer);
  }, [query, filter, records]);

  const results = React.useMemo(
    () => searchRecords(records, query, filter),
    [records, query, filter],
  );
  const hasQuery = Boolean(query.trim());

  return (
    <main className="nexo-search-preview">
      <header className="nexo-search-preview-header">
        <span>pesquisa</span>
        <h1>encontre no Nex</h1>
      </header>

      <label className="nexo-search-preview-field">
        <MagnifyingGlass size={19} aria-hidden="true" />
        <input
          ref={inputRef}
          type="search"
          value={query}
          placeholder="Buscar no Nex…"
          aria-label="Buscar no Nex"
          onChange={(event) => setQuery(event.target.value)}
        />
        {hasQuery && (
          <button
            type="button"
            aria-label="Limpar busca"
            onClick={() => {
              setQuery('');
              inputRef.current?.focus();
            }}
          >
            <X size={18} aria-hidden="true" />
          </button>
        )}
      </label>

      <div className="nexo-search-preview-filters" role="group" aria-label="Filtrar resultados">
        {FILTERS.map((option) => (
          <button
            type="button"
            aria-pressed={filter === option}
            className={filter === option ? 'is-selected' : ''}
            key={option}
            onClick={() => setFilter(option)}
          >
            {option}
          </button>
        ))}
      </div>

      <section className="nexo-search-preview-results" aria-live="polite" aria-busy={isSearching}>
        {isSearching && <p className="nexo-search-preview-state">pesquisando...</p>}
        {!isSearching && !hasQuery && (
          <p className="nexo-search-preview-state">Digite para pesquisar em foco, regras e notas.</p>
        )}
        {!isSearching && hasQuery && results.length === 0 && (
          <p className="nexo-search-preview-state">Nenhum resultado encontrado.</p>
        )}
        {!isSearching && results.length > 0 && (
          <div className="nexo-search-preview-list">
            {results.map((result) => (
              <article className="nexo-search-preview-result" key={result.id}>
                <div>
                  <span>{result.section}</span>
                  <h2>{result.title}</h2>
                  <p>{result.excerpt}</p>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

export { DEMO_RECORDS, searchRecords };
