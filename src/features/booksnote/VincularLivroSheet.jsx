import { useState, useMemo, useRef } from 'react';
import { Trash, X } from '@phosphor-icons/react';
import Modal from '../../components/Modal.jsx';
import { useStored } from '../../hooks/useStored.js';
import styles from './VincularLivroSheet.module.css';

// ─────────────────────────────────────────────
// Mock de biblioteca (substitua por fetch/API)
// ─────────────────────────────────────────────
const MOCK_LIBRARY = [
  {
    id: 'dune',
    title: 'Dune',
    shortTitle: 'DUNE',
    author: 'Frank Herbert',
    year: 1965,
    genre: 'fiction',
    tags: ['ficção científica'],
    progress: 38,
    reading: true,
    cover: 'linear-gradient(160deg,#b87d2a,#7a500f)',
    coverText: '#faecc8',
    paletteKey: 'dune',
  },
  {
    id: 'children-dune',
    title: 'Children of Dune',
    shortTitle: 'CHILD.\nDUNE',
    author: 'Frank Herbert',
    year: 1976,
    genre: 'fiction',
    tags: ['ficção científica'],
    progress: 0,
    status: 'later',
    cover: 'linear-gradient(160deg,#5a4a2a,#3a2e18)',
    coverText: '#d4b870',
    paletteKey: 'dune',
  },
  {
    id: 'god-emperor',
    title: 'God Emperor of Dune',
    shortTitle: 'GOD\nEMP.',
    author: 'Frank Herbert',
    year: 1981,
    genre: 'fiction',
    tags: ['ficção científica'],
    progress: 0,
    reading: false,
    cover: 'linear-gradient(160deg,#2a3a1a,#1a2510)',
    coverText: '#c8e890',
    paletteKey: null,
  },
  {
    id: 'foundation',
    title: 'Foundation',
    shortTitle: 'FOUND.',
    author: 'Isaac Asimov',
    year: 1951,
    genre: 'fiction',
    tags: ['ficção científica', 'clássico'],
    progress: 72,
    reading: true,
    cover: 'linear-gradient(160deg,#2a4a6a,#1a2f45)',
    coverText: '#b0d0f0',
    paletteKey: 'foundation',
  },
  {
    id: 'sapiens',
    title: 'Sapiens',
    shortTitle: 'SAPI\nENS',
    author: 'Yuval Noah Harari',
    year: 2011,
    genre: 'nonfiction',
    tags: ['história', 'não-ficção'],
    progress: 0,
    reading: false,
    cover: 'linear-gradient(160deg,#3a2a1a,#241a0e)',
    coverText: '#d4a860',
    paletteKey: null,
  },
];

const FILTERS = [
  { key: 'all', label: 'todos' },
  { key: 'reading', label: 'lendo' },
  { key: 'later', label: 'quero ler' },
  { key: 'completed', label: 'concluídos' },
];

const BOOK_STATUS = [
  { key: 'reading', label: 'lendo' },
  { key: 'later', label: 'quero ler' },
  { key: 'completed', label: 'concluído' },
];

// ─────────────────────────────────────────────
// Mini capa
// ─────────────────────────────────────────────
function MiniCover({ book }) {
  return (
    <div
      className={styles.miniCover}
      style={{ background: book.coverColor ? `linear-gradient(160deg,${book.coverColor},#1d1d1d)` : book.cover }}
    >
      <span className={styles.miniCoverSub} style={{ color: book.coverText }}>
        {book.author.split(' ').pop()}
      </span>
      <span className={styles.miniCoverName} style={{ color: book.coverText }}>
        {book.shortTitle}
      </span>
      <div className={styles.miniCoverSpine} />
    </div>
  );
}

// ─────────────────────────────────────────────
// COMPONENTE PRINCIPAL
// ─────────────────────────────────────────────
export default function VincularLivroSheet({ onClose, onConfirm }) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [selected, setSelected] = useState(null);
  const [customBooks, setCustomBooks] = useStored('books-library', []);
  const [newFocusPresentation] = useStored('new-focus-presentation', 'modal');
  const searchRef = useRef(null);

  const library = Array.isArray(customBooks) ? customBooks : [];

  // filtragem
  const results = useMemo(() => {
    return library.filter(book => {
      const q = query.toLowerCase();
      const matchesQuery =
        !q ||
        book.title.toLowerCase().includes(q) ||
        book.author.toLowerCase().includes(q);

      const matchesFilter =
        filter === 'all' ||
        filter === 'reading' && book.status === 'reading' ||
        filter === 'later' && book.status === 'later' ||
        filter === 'completed' && book.status === 'completed';

      return matchesQuery && matchesFilter;
    });
  }, [filter, library, query]);

  const handleSelect = (book) => {
    setSelected(prev => (prev?.id === book.id ? null : book));
  };

  const updateBookStatus = (book, status) => {
    setCustomBooks((previous) => previous.map((item) => (
      item.id === book.id
        ? { ...item, status, reading: status === 'reading' }
        : item
    )));
    if (selected?.id === book.id) setSelected((current) => ({ ...current, status }));
  };

  const handleConfirm = () => {
    if (selected) onConfirm(selected);
  };

  const removeCustomBook = (book) => {
    setCustomBooks((previous) => previous.filter((item) => item.id !== book.id));
    if (selected?.id === book.id) setSelected(null);
  };

  return (
    <>
      <Modal
        open
        title="vincular livro"
        onClose={onClose}
        variant={newFocusPresentation === 'drawer' ? 'drawer' : 'default'}
        closeIcon="caret"
        className="vincular-livro-drawer"
      >
      <div className={styles.sheet}>
        <div className={styles.header}>
          <span className={`${styles.title} ${newFocusPresentation !== 'drawer' ? styles.titleModal : ''}`}>
            vincular livro
          </span>
        </div>

        {/* search */}
        <div className={styles.searchWrap}>
          <svg className={styles.searchIcon} width="15" height="15" viewBox="0 0 16 16" fill="none">
            <circle cx="6.5" cy="6.5" r="4.5" stroke="currentColor" strokeWidth="1.5" />
            <path d="M11 11l3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          <input
            ref={searchRef}
            className={`${styles.searchInput} vincular-livro-search-input`}
            placeholder="título, autor ou ISBN..."
            value={query}
            onChange={e => setQuery(e.target.value)}
            autoFocus
          />
          {query && (
            <button className={styles.clearBtn} onClick={() => setQuery('')}>✕</button>
          )}
        </div>

        {/* filtros */}
        <div
          className={styles.filters}
        >
          {FILTERS.map(f => (
            <button
              key={f.key}
              className={`${styles.filter} ${filter === f.key ? styles.filterActive : ''} ${styles[`filter-${f.key}`]}`}
              onClick={() => setFilter(f.key)}
            >
              {f.label.toLocaleLowerCase('pt-BR')}
            </button>
          ))}
        </div>

        {/* preview do selecionado */}
        {selected && (
          <div
            className={styles.selectedPreview}
            style={{ borderColor: 'var(--surface-3)', background: 'var(--bg-deep)' }}
          >
            <div className={styles.previewCover} style={{ background: selected.cover }}>
              <span className={styles.previewCoverName} style={{ color: selected.coverText }}>
                {selected.shortTitle}
              </span>
            </div>
            <div className={styles.previewBody}>
              <div className={styles.previewLabel}>selecionado</div>
              <div className={styles.previewTitle}>{selected.title}</div>
              <div className={styles.previewAuthor}>{selected.author}</div>
              <div className={styles.statusActions} role="group" aria-label={`Status de ${selected.title}`}>
                {BOOK_STATUS.map((status) => (
                  <button
                    key={status.key}
                    type="button"
                    className={`${styles.statusAction} ${selected.status === status.key ? styles.statusActive : ''} ${styles[`status-action-${status.key}`]}`}
                    onClick={() => updateBookStatus(selected, status.key)}
                  >
                    {status.label}
                  </button>
                ))}
              </div>
            </div>
            <button
              type="button"
              className={styles.removeBtn}
              onClick={() => setSelected(null)}
              aria-label="Limpar seleção do livro"
              title="Limpar seleção"
            >
              <X size={16} weight="bold" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* resultados */}
        <div className={styles.resultsLabel}>
          {results.length} resultado{results.length !== 1 ? 's' : ''}
        </div>

        <div className={styles.results}>
          {results.length === 0 && (
            <div className={styles.empty}>nenhum livro encontrado</div>
          )}
          {results.map(book => {
            const isSelected = selected?.id === book.id;
            return (
              <div
                key={book.id}
                className={`${styles.result} ${isSelected ? styles.resultSelected : ''}`}
                onClick={() => handleSelect(book)}
              >
                <div
                  className={`nexo-planner-check${isSelected ? ' is-completed' : ''}`}
                >
                  {isSelected && <span className="nexo-planner-check-dot" aria-hidden="true" />}
                </div>
                <MiniCover book={book} />
                <div className={styles.resultInfo}>
                  <div className={styles.resultTitle}>{book.title}</div>
                  <div className={styles.resultAuthor}>{book.author} · {book.year}</div>
                  <div className={styles.resultTags}>
                    {book.tags.map(t => (
                      <span
                        key={t}
                        className={styles.resultTag}
                        style={
                          isSelected
                            ? { background: 'rgba(200,136,42,0.14)', color: '#c8882a' }
                            : {}
                        }
                      >
                        {t}
                      </span>
                    ))}
                    {book.status && (
                      <span className={`${styles.resultTag} ${styles[`status-${book.status}`]}`}>
                        {BOOK_STATUS.find((item) => item.key === book.status)?.label}
                      </span>
                    )}
                  </div>
                  {book.status === 'reading' && (
                    <div className={styles.progressRow}>
                      <div className={styles.progressBar}>
                        <div
                          className={styles.progressFill}
                          style={{
                            width: `${book.progress}%`,
                            background: isSelected ? '#c8882a' : '#2a2a2a',
                          }}
                        />
                      </div>
                      <span
                        className={styles.progressPct}
                        style={{ color: isSelected ? '#c8882a' : '#2a2a2a' }}
                      >
                        {book.progress}%
                      </span>
                    </div>
                  )}
                </div>
                {String(book.id).startsWith('custom-') && (
                  <button
                    type="button"
                    className={styles.deleteBook}
                    onClick={(event) => {
                      event.stopPropagation();
                      removeCustomBook(book);
                    }}
                    aria-label={`Excluir ${book.title}`}
                    title="Excluir livro"
                  >
                    <Trash size={15} aria-hidden="true" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* footer */}
        <div className={styles.footer}>
          <button className={styles.btnCancel} onClick={onClose}>cancelar</button>
          <button
            className={`${styles.btnConfirm} vincular-livro-confirm-button primary start focus-settings-save`}
            disabled={!selected}
            onClick={handleConfirm}
          >
            {selected ? `vincular "${selected.title}"` : 'vincular'}
          </button>
        </div>
      </div>
      </Modal>
    </>
  );
}

// ─────────────────────────────────────────────
// USO:
// const [showVincular, setShowVincular] = useState(false);
//
// {showVincular && (
//   <VincularLivroSheet
//     onClose={() => setShowVincular(false)}
//     onConfirm={(book) => {
//       setTaskBook(book);
//       setShowVincular(false);
//     }}
//   />
// )}
// ─────────────────────────────────────────────
