import ExpandableTextarea from '../../components/ExpandableTextarea.jsx';
import { useEffect, useState } from 'react';
import { BookOpen, CaretDown, X } from '@phosphor-icons/react';
import { focusColors } from '../../components/focusColors.js';
import styles from './BookTaskCard.module.css';

// ─────────────────────────────────────────────
// Paleta padrão por livro (pode vir de color-thief futuramente)
// ─────────────────────────────────────────────
const BOOK_PALETTES = {
  dune: {
    primary: '#c8882a',
    surface: 'rgba(200,136,42,0.07)',
    border: 'rgba(200,136,42,0.18)',
    tag: 'rgba(200,136,42,0.14)',
    tagText: '#c8882a',
    progress: '#c8882a',
    cover: 'linear-gradient(160deg,#b87d2a,#7a500f)',
    coverText: '#faecc8',
  },
  foundation: {
    primary: '#6fa8d4',
    surface: 'rgba(111,168,212,0.07)',
    border: 'rgba(111,168,212,0.18)',
    tag: 'rgba(111,168,212,0.14)',
    tagText: '#6fa8d4',
    progress: '#6fa8d4',
    cover: 'linear-gradient(160deg,#2a4a6a,#1a2f45)',
    coverText: '#b0d0f0',
  },
};

// ─────────────────────────────────────────────
// Mini capa do livro
// ─────────────────────────────────────────────
function MiniCover({ book, palette, size = 'md' }) {
  const sizes = { sm: { w: 32, h: 44 }, md: { w: 42, h: 58 }, lg: { w: 54, h: 74 } };
  const { w, h } = sizes[size];

  return (
    <div
      className={styles.cover}
      style={{
        width: w,
        height: h,
        background: palette.cover,
      }}
    >
      <span className={styles.coverSub} style={{ color: palette.coverText }}>
        {book.author.split(' ').pop()}
      </span>
      <span className={styles.coverTitle} style={{ color: palette.coverText }}>
        {book.shortTitle || book.title}
      </span>
      <div className={styles.coverSpine} />
    </div>
  );
}

// ─────────────────────────────────────────────
// ESTADO: sem leitura atual
// ─────────────────────────────────────────────
function EmptyBookCard({ task, onLinkBook }) {
  return (
    <button
      type="button"
      className={`${styles.bookLinkButton} start-play-button`}
      onClick={onLinkBook}
      aria-label={`Vincular livro à atividade ${task.name}`}
    >
      <BookOpen size={18} weight="regular" aria-hidden="true" />
    </button>
  );
}

// ─────────────────────────────────────────────
// ESTADO: colapsado (com livro vinculado)
// ─────────────────────────────────────────────
function CollapsedBookCard({ task, book, palette, onExpand, onToggleDone }) {
  return (
    <div
      className={styles.card}
      style={{
        '--bk-primary': palette.primary,
        '--bk-border': palette.border,
        '--bk-surface': palette.surface,
        border: '1px solid #000',
        background: 'var(--bg-deep)',
      }}
    >
      <div className={styles.row} onClick={onExpand}>
        <div className={styles.checkboxWrap} onClick={e => { e.stopPropagation(); onToggleDone(); }}>
          <div className={`nexo-planner-check${task.done ? ' is-completed' : ''}`}>
            {task.done && <span className="nexo-planner-check-dot" aria-hidden="true" />}
          </div>
        </div>

        <div className={styles.body}>
          <div className={`${styles.taskName} ${task.done ? styles.taskDone : ''}`}>{task.name}</div>
          <div className={styles.bookChip} style={{ background: palette.tag, color: palette.tagText }}>
            {book.title} · {book.progress}%
          </div>
        </div>

        <div className={styles.meta}>
          <MiniCover book={book} palette={palette} size="sm" />
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// ESTADO: expandido
// ─────────────────────────────────────────────
function ExpandedBookCard({ task, book, palette, onCollapse, onToggleDone, onUpdateBook, onClearBook }) {
  const [editing, setEditing] = useState(false);
  const [draftTitle, setDraftTitle] = useState(book.title || '');
  const [draftAuthor, setDraftAuthor] = useState(book.author || '');
  const [draftReference, setDraftReference] = useState(book.reference || '');
  const [draftTags, setDraftTags] = useState(Array.isArray(book.tags) ? book.tags.join(', ') : '');
  const [draftCoverColor, setDraftCoverColor] = useState(book.coverColor || '#c8882a');
  const [draftTotalPages, setDraftTotalPages] = useState(Number(book.totalPages) || 0);
  const [draftCurrentPage, setDraftCurrentPage] = useState(Number(book.currentPage) || 0);
  const [draftProgress, setDraftProgress] = useState(Number(book.progress) || 0);
  const calculatedProgress = draftTotalPages > 0
    ? Math.min(100, Math.max(0, Math.round((draftCurrentPage / draftTotalPages) * 100)))
    : draftProgress;

  const startEditing = () => {
    setDraftTitle(book.title || '');
    setDraftAuthor(book.author || '');
    setDraftReference(book.reference || '');
    setDraftTags(Array.isArray(book.tags) ? book.tags.join(', ') : '');
    setDraftCoverColor(book.coverColor || '#c8882a');
    setDraftTotalPages(Number(book.totalPages) || 0);
    setDraftCurrentPage(Number(book.currentPage) || 0);
    setDraftProgress(Number(book.progress) || 0);
    setEditing(true);
  };

  const saveEditing = () => {
    const title = draftTitle.trim();
    if (!title) return;
    onUpdateBook({
      title,
      author: draftAuthor.trim(),
      shortTitle: title.length > 12 ? `${title.slice(0, 9)}.` : title.toUpperCase(),
      reference: draftReference.trim(),
      tags: [...new Set(draftTags.split(',').map((tag) => tag.trim()).filter(Boolean))].slice(0, 10),
      coverColor: draftCoverColor,
      totalPages: Math.max(0, Math.round(draftTotalPages)),
      currentPage: Math.min(Math.max(0, Math.round(draftTotalPages)), Math.max(0, Math.round(draftCurrentPage))),
      progress: calculatedProgress,
    });
    setEditing(false);
  };

  return (
    <div
      className={`${styles.card} ${styles.cardExpanded}`}
      style={{
        '--bk-primary': palette.primary,
        '--bk-border': palette.border,
        '--bk-surface': palette.surface,
        border: '1px solid #000',
        background: 'var(--bg-deep)',
      }}
    >
      {/* header */}
      <div className={styles.row}>
        <div className={styles.checkboxWrap} onClick={onToggleDone}>
          <div className={`nexo-planner-check${task.done ? ' is-completed' : ''}`}>
            {task.done && <span className="nexo-planner-check-dot" aria-hidden="true" />}
          </div>
        </div>
        <div className={styles.body}>
          <div className={`${styles.taskName} ${task.done ? styles.taskDone : ''}`}>{task.name}</div>
          {task.sub && <div className={styles.taskSub}>{task.sub}</div>}
        </div>
        <button className={styles.collapseBtn} onClick={onCollapse}>
          <CaretDown className={styles.collapseIcon} size={13} weight="bold" aria-hidden="true" />
        </button>
      </div>

      {/* separador */}
      <div className={styles.sep} style={{ background: palette.border }} />

      {/* bloco do livro */}
      <div className={styles.bookBlock}>
        <MiniCover book={book} palette={palette} size="lg" />
        <div className={styles.bookInfo}>
          {editing ? (
            <div className={styles.bookEditor}>
              <label>
                livro
                <input value={draftTitle} onChange={(event) => setDraftTitle(event.target.value)} maxLength={120} />
              </label>
              <label>
                autor
                <input value={draftAuthor} onChange={(event) => setDraftAuthor(event.target.value)} maxLength={120} />
              </label>
              <label>
                referências
                <ExpandableTextarea
                  value={draftReference}
                  onChange={(event) => setDraftReference(event.target.value)}
                  maxLength={2000}
                  rows={3}
                  placeholder="capítulo, página ou anotação"
                />
              </label>
              <label>
                tags
                <input
                  value={draftTags}
                  onChange={(event) => setDraftTags(event.target.value)}
                  placeholder="ficção científica, clássico"
                />
              </label>
              <label className={styles.colorEditor}>
                cor da capa
                <span className={styles.colorOptions}>
                  {focusColors.map(({ name, value }) => (
                    <button
                      type="button"
                      key={value}
                      className={draftCoverColor === value ? styles.colorOptionSelected : styles.colorOption}
                      style={{ background: value }}
                      onClick={() => setDraftCoverColor(value)}
                      aria-label={name}
                      title={name}
                    />
                  ))}
                </span>
              </label>
              <div className={styles.pageEditor}>
                <label>
                  páginas totais
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={draftTotalPages}
                    onChange={(event) => setDraftTotalPages(Math.max(0, Number(event.target.value) || 0))}
                  />
                </label>
                <label>
                  página atual
                  <input
                    type="number"
                    min="0"
                    max={Math.max(draftTotalPages, 0)}
                    step="1"
                    value={draftCurrentPage}
                    onChange={(event) => setDraftCurrentPage(Math.max(0, Number(event.target.value) || 0))}
                  />
                </label>
              </div>
              <label className={styles.progressEditor}>
                progresso
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="1"
                  value={calculatedProgress}
                  className={`${calculatedProgress === 0 ? styles.progressAtMin : ''}${calculatedProgress === 100 ? ` ${styles.progressAtMax}` : ''}`}
                  style={{
                    '--book-progress': `${calculatedProgress}%`,
                    '--book-active': calculatedProgress === 0 ? '#29292b' : '#fa7321',
                    '--book-thumb-shadow': calculatedProgress === 0
                      ? 'none'
                      : '0 0 0 3px #fa7321',
                  }}
                  onChange={(event) => {
                    const progress = Number(event.target.value);
                    setDraftProgress(progress);
                    if (draftTotalPages > 0) {
                      setDraftCurrentPage(Math.round((progress / 100) * draftTotalPages));
                    }
                  }}
                  aria-label="Progresso do livro"
                />
                <strong>{calculatedProgress}%</strong>
              </label>
              {draftTotalPages > 0 && (
                <div className={styles.pageProgressPreview}>
                  progresso <strong>{calculatedProgress}%</strong>
                </div>
              )}
            </div>
          ) : (
            <>
              <div className={styles.bookLabel} style={{ color: palette.primary }}>referência</div>
              <div className={styles.bookTitle}>{book.title}</div>
              <div className={styles.bookAuthor}>{book.author}</div>
              {book.reference && <div className={styles.bookReference}>{book.reference}</div>}

              <div className={styles.progressRow}>
                <div className={styles.progressBar}>
                  <div
                    className={`${styles.progressFill}${book.progress === 0 ? ` ${styles.progressAtMin}` : ''}`}
                    style={{ width: `${book.progress}%`, background: palette.progress }}
                  />
                </div>
                <span className={styles.progressPct} style={{ color: palette.primary }}>{book.progress}%</span>
              </div>
              {Number(book.totalPages) > 0 && (
                <div className={styles.pageCount}>
                  {book.currentChapter ? `${book.currentChapter} · ` : ''}
                  página {Number(book.currentPage) || 0} de {Number(book.totalPages)}
                </div>
              )}
              {Number(book.totalPages) <= 0 && book.currentChapter && (
                <div className={styles.pageCount}>{book.currentChapter}</div>
              )}

              <div className={styles.bookTags}>
                {(Array.isArray(book.tags) ? book.tags : []).map(t => (
                  <span key={t} className={styles.bookTag} style={{ background: palette.tag, color: palette.tagText }}>
                    {t}
                  </span>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* separador */}
      <div className={styles.sep} style={{ background: palette.border }} />

      {/* meta inferior */}
      <div className={styles.footer}>
        <div className={styles.footerLeft}>
          <span className={styles.footerMeta}>{task.time}</span>
          {task.duration && (
            <span className={styles.footerMeta}>{task.duration} min</span>
          )}
        </div>
        <div className={styles.footerActions}>
          <button className={styles.actionBtn} onClick={editing ? saveEditing : startEditing} aria-label={editing ? 'Salvar edição do livro' : 'Editar livro'}>
            {editing ? (
              <svg width="13" height="13" viewBox="0 0 16 16" fill="none">
                <path d="M3 8l3 3 7-7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            ) : (
            <svg width="13" height="13" viewBox="0 0 16 16" fill="none">
              <path d="M11 2l3 3-8 8H3v-3l8-8z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
            </svg>
            )}
          </button>
          <button
            className={`${styles.actionBtn} ${styles.actionClear}`}
            onClick={onClearBook}
            aria-label="Limpar livro vinculado"
            title="Limpar livro vinculado"
          >
            <X size={18} weight="bold" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// COMPONENTE PRINCIPAL
// ─────────────────────────────────────────────
export default function BookTaskCard({
  task,
  initialState = 'collapsed', // 'expanded' | 'collapsed' | 'empty'
  onLinkBook,
  onEdit,
  onDelete,
  onClearBook,
  onToggleDone,
  showTaskDone = true,
}) {
  const [state, setState] = useState(initialState);
  const [done, setDone] = useState(task.done || false);

  useEffect(() => {
    if (task.book && state === 'empty') setState('collapsed');
  }, [task.book, state]);

  const book = task.book;
  const displayBook = book?.status === 'completed'
    ? {
      ...book,
      progress: 100,
      currentPage: Number(book.totalPages) > 0 ? Number(book.totalPages) : book.currentPage,
    }
    : book;
  const basePalette = displayBook
    ? (BOOK_PALETTES[displayBook.paletteKey] || BOOK_PALETTES.dune)
    : null;
  const palette = displayBook?.coverColor
    ? {
      ...basePalette,
      primary: displayBook.coverColor,
      progress: displayBook.coverColor,
      tagText: displayBook.coverColor,
      cover: `linear-gradient(160deg, ${displayBook.coverColor}, #1d1d1d)`,
    }
    : basePalette;
  const taskWithDone = { ...task, done: showTaskDone ? done : false };

  if (state === 'empty' || !book) {
    return <EmptyBookCard task={taskWithDone} onLinkBook={onLinkBook} />;
  }

  if (state === 'collapsed') {
    return (
      <CollapsedBookCard
        task={taskWithDone}
        book={displayBook}
        palette={palette}
        onExpand={() => setState('expanded')}
        onToggleDone={() => {
          setDone(d => !d);
          onToggleDone?.();
        }}
      />
    );
  }

  return (
    <ExpandedBookCard
      task={taskWithDone}
      book={displayBook}
      palette={palette}
      onCollapse={() => setState('collapsed')}
      onToggleDone={() => {
        setDone(d => !d);
        onToggleDone?.();
      }}
      onUpdateBook={onEdit}
      onClearBook={onClearBook || onDelete}
    />
  );
}

// ─────────────────────────────────────────────
// USO:
// <BookTaskCard
//   task={{
//     name: "Capítulo VII – Arrakis",
//     sub: "resumir principais pontos do capítulo",
//     time: "09:00",
//     duration: 45,
//     book: {
//       title: "Dune",
//       shortTitle: "DUNE",
//       author: "Frank Herbert",
//       progress: 38,
//       tags: ["ficção científica", "lendo"],
//       paletteKey: "dune",
//     }
//   }}
//   initialState="expanded"
//   onLinkBook={() => setShowVincular(true)}
//   onEdit={() => {}}
//   onDelete={() => {}}
// />
// ─────────────────────────────────────────────
