import { useState } from 'react';
import { BookOpen, CaretDown, NotePencil, PencilSimple, Star, Trash, X } from '@phosphor-icons/react';
import { reconcileReadingLibrary } from '../../lib/readingReconcile.js';
import Modal from '../../components/Modal.jsx';
import { focusColors } from '../../components/focusColors.js';
import { useStored } from '../../hooks/useStored.js';
import { createPlanItem, localDate } from '../../models/plan.js';
import styles from './BookLibrarySheet.module.css';

const BOOK_STATUS = [
  { key: 'reading', label: 'lendo' },
  { key: 'later', label: 'quero ler' },
  { key: 'completed', label: 'concluídos' },
];

function MiniCover({ book }) {
  return (
    <div
      className={styles.miniCover}
      style={{ background: book.coverColor ? `linear-gradient(160deg,${book.coverColor},#1d1d1d)` : book.cover }}
    >
      <span style={{ color: book.coverText }}>{book.author.split(' ').pop()}</span>
      <strong style={{ color: book.coverText }}>{book.shortTitle || book.title}</strong>
      <div />
    </div>
  );
}

function formatSessionDuration(session) {
  if (session.actualSeconds == null) return `${session.minutes || 0} minutos`;
  const seconds = Math.max(0, Math.round(Number(session.actualSeconds)));
  return `${Math.floor(seconds / 60)}m ${String(seconds % 60).padStart(2, '0')}s`;
}

function AddBookPanel({ book, onAdd, onClose }) {
  const [title, setTitle] = useState(book?.title || '');
  const [author, setAuthor] = useState(book?.author || '');
  const [pages, setPages] = useState(book?.totalPages ? String(book.totalPages) : '');
  const [tags, setTags] = useState(Array.isArray(book?.tags) ? book.tags.join(', ') : '');
  const [coverColor, setCoverColor] = useState(book?.coverColor || '#c8882a');

  const submit = (event) => {
    event.preventDefault();
    const normalizedTitle = title.trim();
    const normalizedAuthor = author.trim();
    if (!normalizedTitle || !normalizedAuthor) return;
    const totalPages = Math.max(0, Math.round(Number(pages) || 0));
    onAdd({
      id: book?.id || `custom-${Date.now()}`,
      title: normalizedTitle,
      shortTitle: normalizedTitle.length > 12 ? `${normalizedTitle.slice(0, 9)}.` : normalizedTitle.toUpperCase(),
      author: normalizedAuthor,
      year: new Date().getFullYear(),
      genre: 'reference',
      tags: tags.split(',').map((tag) => tag.trim()).filter(Boolean).slice(0, 5),
      progress: book?.progress || 0,
      currentPage: book?.currentPage || 0,
      totalPages,
      reading: book?.reading || false,
      status: book?.status || 'later',
      cover: `linear-gradient(160deg,${coverColor},#1d1d1d)`,
      coverText: '#e8e4de',
      coverColor,
      paletteKey: 'dune',
      reference: '',
    });
    onClose();
  };

  return (
    <aside className={styles.addBookPanel} aria-label="Adicionar livro à biblioteca">
      <div className={styles.addBookHeader}>
        <div className={styles.addBookIntro}>
          <div className={styles.addBookIcon} aria-hidden="true">
            <BookOpen size={18} weight="fill" />
          </div>
          <div>
            <strong>{book ? 'editar livro' : 'adicione um livro à atividade'}</strong>
            <p>preencha os dados e o livro aparecerá na sua biblioteca.</p>
            <div className={styles.addBookSteps}>
              <span><b>1</b> informe</span>
              <span><b>2</b> acompanhe</span>
              <span><b>3</b> vincule</span>
            </div>
          </div>
        </div>
        <button type="button" className={styles.addBookClose} onClick={onClose} aria-label="Fechar adição de livro">
          <X size={15} aria-hidden="true" />
        </button>
      </div>
      <form className={styles.addBookForm} onSubmit={submit}>
        <input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="título do livro" aria-label="Título do livro" required />
        <input value={author} onChange={(event) => setAuthor(event.target.value)} placeholder="autor" aria-label="Autor do livro" required />
        <input type="number" min="0" value={pages} onChange={(event) => setPages(event.target.value)} placeholder="páginas totais" aria-label="Páginas totais" />
        <input value={tags} onChange={(event) => setTags(event.target.value)} placeholder="tags, separadas por vírgula" aria-label="Tags do livro" />
        <label className={styles.addBookColorField}>
          cor da capa
          <span className={styles.addBookColorOptions}>
            {focusColors.map(({ name, value }) => (
              <button
                type="button"
                key={value}
                className={coverColor === value ? styles.addBookColorSelected : styles.addBookColorOption}
                style={{ background: value }}
                onClick={() => setCoverColor(value)}
                aria-label={name}
                title={name}
              />
            ))}
          </span>
        </label>
        <button type="submit" className={`${styles.addBookSubmit} start-play-button`}>
          {book ? 'salvar edição' : 'adicionar à lista'}
        </button>
      </form>
    </aside>
  );
}

function ReadingNotesPanel({ book, minimized, presentation }) {
  const [sessions] = useStored('sessions', []);
  const bookTitle = String(book?.title || '').trim().toLocaleLowerCase('pt-BR');
  const notes = (Array.isArray(sessions) ? sessions : [])
    .filter((session) => {
      const sessionTitle = String(session.title || '').trim().toLocaleLowerCase('pt-BR');
      const sessionBookTitle = String(session.bookTitle || '').trim().toLocaleLowerCase('pt-BR');
      const hasNote = String(session.note || '').trim();
      const belongsToBook = sessionBookTitle === bookTitle
        || (!sessionBookTitle && !bookTitle)
        || (!sessionBookTitle && bookTitle && sessionTitle === bookTitle)
        || (!sessionBookTitle && bookTitle && sessionTitle.includes(bookTitle))
        || (!sessionBookTitle && bookTitle && sessionTitle && bookTitle.includes(sessionTitle));
      return hasNote && belongsToBook;
    })
    .sort((a, b) => (Number(b.timestamp) || 0) - (Number(a.timestamp) || 0));

  return (
    <section
      className={`${styles.notesPanel} ${presentation !== 'drawer' ? styles.notesPanelModal : ''} ${minimized ? styles.notesPanelMinimized : ''}`}
      aria-label="Notas da leitura"
    >
      <div className={`${styles.notesDrawer} ${presentation !== 'drawer' ? styles.notesDrawerModal : ''}`}>
        <div className={styles.notesHeader}>
          <span className={styles.title}>
            notas da leitura
          </span>
          <p>{book?.title ? `reflexões salvas enquanto você lia ${book.title}.` : 'reflexões salvas durante as sessões de foco.'}</p>
        </div>
        {!minimized && (notes.length ? (
          <div className={styles.notesList}>
            {notes.map((session) => (
              <article key={session.id || session.timestamp} className={styles.noteItem}>
                <div className={styles.noteMeta}>
                  <strong>{session.title || 'sessão de foco'}</strong>
                  <span>{session.bookTitle || book?.title || 'foco'}</span>
                </div>
                <p>{session.note}</p>
                {Number.isInteger(Number(session.rating)) && Number(session.rating) >= 1 && Number(session.rating) <= 5 && (
                  <div className={styles.noteRating} aria-label={`Avaliação: ${session.rating} de 5`}>
                    {Array.from({ length: 5 }, (_, index) => (
                      <Star key={index} size={14} weight={index < Number(session.rating) ? 'fill' : 'regular'} aria-hidden="true" />
                    ))}
                    <span>{session.rating}/5</span>
                  </div>
                )}
                <div className={styles.noteCompletion}>
                  <span>concluída · {formatSessionDuration(session)}</span>
                  <time dateTime={new Date(session.timestamp || Date.now()).toISOString()}>
                    {new Date(session.timestamp || Date.now()).toLocaleDateString('pt-BR')}
                  </time>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <p className={styles.empty}>
            {book?.title ? 'nenhuma nota salva para este livro.' : 'nenhuma nota salva durante uma sessão de foco.'}
          </p>
        ))}
      </div>
    </section>
  );
}

export default function BookLibrarySheet({ open, onClose }) {
  const [customBooks, setCustomBooks] = useStored('books-library', []);
  const [newFocusPresentation] = useStored('new-focus-presentation', 'modal');
  const [planItems, setPlanItems] = useStored('plan-items', []);
  const [, setFocusGoals] = useStored('focus-goals', []);
  const library = reconcileReadingLibrary(Array.isArray(customBooks) ? customBooks : [], planItems);
  
  const [notesBook, setNotesBook] = useState(null);
  const [notesMinimized, setNotesMinimized] = useState(false);
  const [addBookOpen, setAddBookOpen] = useState(false);
  const [editingBook, setEditingBook] = useState(null);
  const removeBook = (bookId) => {
    setCustomBooks((previous) => (
      Array.isArray(previous) ? previous.filter((book) => book.id !== bookId) : []
    ));
  };
  const addBookWithActivity = (book) => {
    const readingBook = { ...book, status: 'reading', reading: true };
    setCustomBooks((previous) => [readingBook, ...(Array.isArray(previous) ? previous : [])]);
    setFocusGoals((previous) => {
      const goals = Array.isArray(previous) ? previous : [];
      const exists = goals.some((goal) => (
        String(goal?.name || '').toLocaleLowerCase('pt-BR')
        === readingBook.title.toLocaleLowerCase('pt-BR')
      ));
      return exists ? goals : [...goals, {
        id: `book-goal-${readingBook.id}`,
        name: readingBook.title,
        color: readingBook.coverColor || '#ff7015',
      }];
    });
    const activity = createPlanItem({
      title: readingBook.title,
      date: localDate(),
      targetMinutes: 25,
      priority: 'media',
    });
    setPlanItems((previous) => [
      ...(Array.isArray(previous) ? previous : []),
      { ...activity, book: { ...readingBook } },
    ]);
  };

  return (
    <Modal
      open={open}
      title="leituras"
      onClose={onClose}
      variant={newFocusPresentation === 'drawer' ? 'drawer' : 'default'}
      closeIcon="caret"
      className="vincular-livro-drawer book-library-modal"
    >
      {notesBook && (
        <ReadingNotesPanel
          book={notesBook}
          minimized={notesMinimized}
          presentation={newFocusPresentation}
        />
      )}
      <div className={`${styles.drawer} ${newFocusPresentation !== 'drawer' ? styles.drawerModal : ''}`}>
        {notesBook && (
          <button
            type="button"
            className={styles.notesCloseButton}
            onClick={() => setNotesMinimized((current) => !current)}
            aria-label={notesMinimized ? 'Expandir notas da leitura' : 'Minimizar notas da leitura'}
            title={notesMinimized ? 'Expandir notas' : 'Minimizar notas'}
          >
            <CaretDown className={notesMinimized ? styles.notesExpandIcon : styles.notesMinimizeIcon} size={16} aria-hidden="true" />
          </button>
        )}
        <div className={styles.header}>
          <span className={`${styles.title} ${newFocusPresentation !== 'drawer' ? styles.titleModal : ''}`}>
            leituras
          </span>
          <p>acompanhe seus livros por status.</p>
          <button
            type="button"
            className={`${styles.addBookButton}${addBookOpen ? ` ${styles.addBookButtonOpen}` : ''} start-play-button`}
            onClick={() => {
              setEditingBook(null);
              setAddBookOpen((current) => !current);
            }}
            aria-label={addBookOpen ? 'Fechar adição de livro' : 'Adicionar livro'}
            title={addBookOpen ? 'Fechar adição' : 'Adicionar livro'}
          >
            <BookOpen size={16} aria-hidden="true" />
          </button>
        </div>
        {addBookOpen && (
          <AddBookPanel
            key={editingBook?.id || 'new-book'}
            book={editingBook}
            onAdd={(book) => {
              if (editingBook) {
                setCustomBooks((previous) => (
                  (Array.isArray(previous) ? previous : []).map((item) => (
                    item.id === editingBook.id ? book : item
                  ))
                ));
              } else {
                addBookWithActivity(book);
              }
            }}
            onClose={() => {
              setEditingBook(null);
              setAddBookOpen(false);
            }}
          />
        )}
        <div className={styles.summary} aria-label="Resumo da biblioteca">
          <strong>{library.length}</strong>
          <span>{library.length === 1 ? 'livro salvo' : 'livros salvos'}</span>
        </div>
        {BOOK_STATUS.map((status) => {
          const books = library.filter((book) => book.status === status.key);
          return (
            <section key={status.key} className={`${styles.group} ${styles[`group-${status.key}`]}`}>
              <div className={styles.groupHeader}>
                <h3>{status.label}</h3>
                <span>{books.length}</span>
              </div>
              {books.length ? (
                <div className={styles.list}>
                  {books.map((book) => (
                    <div key={book.id} className={styles.itemRow}>
                      <button
                        type="button"
                        className={`${styles.notesBookButton}${notesBook?.id === book.id ? ` ${styles.notesButtonActive}` : ''} start-play-button`}
                        onClick={() => {
                          if (notesBook?.id === book.id) {
                            setNotesBook(null);
                            setNotesMinimized(false);
                            return;
                          }
                          setNotesBook(book);
                          setNotesMinimized(false);
                        }}
                        aria-label={`Abrir notas de ${book.title}`}
                        title="Abrir notas da leitura"
                      >
                        <NotePencil size={15} aria-hidden="true" />
                      </button>
                      <div className={styles.item}>
                        <MiniCover book={book} />
                        <div className={styles.itemBody}>
                          <strong>{book.title}</strong>
                          <span>{book.author}</span>
                          {status.key === 'reading' && <small>{book.progress || 0}% concluído</small>}
                        </div>
                        <button
                          type="button"
                          className={styles.notesButton}
                          onClick={() => {
                            if (addBookOpen && editingBook?.id === book.id) {
                              setEditingBook(null);
                              setAddBookOpen(false);
                              return;
                            }
                            setEditingBook(book);
                            setAddBookOpen(true);
                          }}
                          aria-label={`Editar ${book.title}`}
                          title="Editar livro"
                        >
                          <PencilSimple size={18} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className={styles.deleteButton}
                          onClick={() => removeBook(book.id)}
                          aria-label={`Excluir ${book.title}`}
                          title="Excluir livro"
                        >
                          <Trash size={18} aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className={styles.empty}>nenhuma leitura nesta categoria.</p>
              )}
            </section>
          );
        })}
      </div>
    </Modal>
  );
}
