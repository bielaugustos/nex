import React from 'react';
import { BookOpen, Books, CaretRight, Eye, EyeSlash } from '@phosphor-icons/react';
import FocusPlanner from './FocusPlanner.jsx';
import BookTaskCard from '../features/booksnote/BookTaskCard.jsx';
import VincularLivroSheet from '../features/booksnote/VincularLivroSheet.jsx';
import BookLibrarySheet from '../features/booksnote/BookLibrarySheet.jsx';
import { useStored } from '../hooks/useStored.js';
import { createPlanItem, localDate } from '../models/plan.js';
import { applyReadingProgress, extractReadingProgress } from '../lib/readingProgress.js';

const BOOK_SUGGESTION_PLACEHOLDERS = [
  { id: 'one', title: 'livros selecionados para você', category: 'em breve' },
  { id: 'two', title: 'sugestões por hábito de leitura', category: 'em breve' },
  { id: 'three', title: 'novas leituras para descobrir', category: 'em breve' },
];

function BookSuggestions() {
  return (
    <section className="focus-home-book-suggestions" aria-label="Sugestões de livros">
      <div className="focus-home-book-suggestions-heading">
        <div>
          <strong>sugestões para sua leitura</strong>
          <span>com base nos seus hábitos</span>
        </div>
        <button type="button" aria-label="Ver mais sugestões" title="Ver mais sugestões">
          <CaretRight size={17} weight="bold" aria-hidden="true" />
        </button>
      </div>
      <div className="focus-home-book-suggestions-track">
        {BOOK_SUGGESTION_PLACEHOLDERS.map((book) => (
          <article className="focus-home-book-product is-placeholder" key={book.id}>
            <div className="focus-home-book-product-cover" aria-hidden="true">
              <span />
            </div>
            <div className="focus-home-book-product-body">
              <span className="focus-home-book-product-category">{book.category}</span>
              <strong>{book.title}</strong>
              <small>serão definidas pela sua leitura</small>
              <span className="focus-home-book-product-note">integração com recomendações</span>
              <div className="focus-home-book-product-footer">
                <b>em desenvolvimento</b>
                <button type="button" disabled>em breve</button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

export default function FocusTodayTasks({
  planItems = [], setPlanItems, sessions = [], selectedIds = [], setSelectedIds, askCompleteId = null,
  onResolveAsk, onDateChange, period = 'dia', view = '',
  pageTitle = null,
}) {
  const [linkTaskId, setLinkTaskId] = React.useState(null);
  const [libraryOpen, setLibraryOpen] = React.useState(false);
  const [, setFocusGoals] = useStored('focus-goals', []);
  const [summaryHidden, setSummaryHidden] = useStored('planner-summary-hidden', false);
  const today = localDate();
  const isTodayView = view === '' || view === 'today';
  const visibleItems = isTodayView
    ? (Array.isArray(planItems) ? planItems : []).filter((item) => item?.date === today)
    : [];
  const linkedBookItem = isTodayView ? (visibleItems.find((item) => item.book) ||
    (Array.isArray(planItems) ? [...planItems].reverse().find((item) => item?.book) : null) || null) : null;
  const bookCardItem = linkedBookItem || visibleItems[0] || null;

  React.useEffect(() => {
    if (!linkedBookItem?.book || !Array.isArray(sessions) || sessions.length === 0) return;
    const bookTitle = String(linkedBookItem.book.title || '').trim().toLocaleLowerCase('pt-BR');
    const latestLinkedSession = [...sessions]
      .sort((a, b) => (Number(b.timestamp) || 0) - (Number(a.timestamp) || 0))
      .find((session) => {
        const sessionBookTitle = String(session.bookTitle || '').trim().toLocaleLowerCase('pt-BR');
        const sessionCategory = String(session.category || '').trim().toLocaleLowerCase('pt-BR');
        return session.planItemId === linkedBookItem.id
          || sessionBookTitle === bookTitle
          || sessionCategory === bookTitle;
      });
    if (!latestLinkedSession) return;

    const progress = extractReadingProgress(
      [latestLinkedSession.title, latestLinkedSession.bookChapter, latestLinkedSession.bookPageEnd != null
        ? `página ${latestLinkedSession.bookPageEnd}` : ''].filter(Boolean).join(' · '),
    );
    if (!progress.chapter && progress.pageEnd == null) return;

    setPlanItems((previous) => {
      const current = Array.isArray(previous) ? previous : [];
      let changed = false;
      const next = current.map((item) => {
        if (item.id !== linkedBookItem.id || !item.book) return item;
        const nextBook = applyReadingProgress(item.book, progress);
        changed = nextBook.currentPage !== item.book.currentPage
          || nextBook.progress !== item.book.progress
          || nextBook.currentChapter !== item.book.currentChapter
          || nextBook.totalPages !== item.book.totalPages;
        return changed ? { ...item, book: nextBook } : item;
      });
      return changed ? next : previous;
    });
  }, [
    linkedBookItem?.id,
    linkedBookItem?.book?.title,
    linkedBookItem?.book?.currentPage,
    linkedBookItem?.book?.progress,
    sessions,
    setPlanItems,
  ]);

  const openBookLink = () => {
    if (bookCardItem && bookCardItem.date === today) {
      setLinkTaskId(bookCardItem.id);
      return;
    }
    const item = createPlanItem({
      title: 'atividade de leitura',
      date: today,
      targetMinutes: 25,
      priority: 'media',
    });
    setPlanItems((previous) => [...(Array.isArray(previous) ? previous : []), item]);
    setLinkTaskId(item.id);
  };

  const bookCard = isTodayView ? (
    <>
      <div className={`focus-home-book-cards${linkedBookItem ? ' has-linked-book' : ' is-empty'}`}>
        <BookTaskCard
          task={{
            name: bookCardItem?.book?.title || bookCardItem?.title || 'atividade de leitura',
            sub: bookCardItem?.notes || '',
            time: bookCardItem?.startTime || '',
            duration: bookCardItem?.targetMinutes || null,
            done: Boolean(bookCardItem?.completed),
            book: bookCardItem?.book || null,
          }}
          initialState={linkedBookItem ? 'collapsed' : 'empty'}
          showTaskDone={!linkedBookItem}
          onLinkBook={openBookLink}
          onEdit={(bookPatch) => bookCardItem && setPlanItems((previous) => (
            (Array.isArray(previous) ? previous : []).map((task) => (
              task.id === bookCardItem.id
                ? { ...task, title: bookPatch.title, book: { ...task.book, ...bookPatch } }
                : task
            ))
          ))}
          onDelete={() => {}}
          onToggleDone={() => bookCardItem && setPlanItems((previous) => (
            (Array.isArray(previous) ? previous : []).map((task) => (
              task.id === bookCardItem.id
                ? {
                  ...task,
                  completed: !task.completed,
                  book: task.book ? { ...task.book } : task.book,
                }
                : task
            ))
          ))}
          onClearBook={bookCardItem ? () => setPlanItems((previous) => (
            (Array.isArray(previous) ? previous : []).map((task) => (
              task.id === bookCardItem.id
                ? { ...task, title: 'atividade de leitura', book: undefined }
                : task
            ))
          )) : undefined}
        />
        <button
          type="button"
          className="focus-home-library-button start-play-button"
          onClick={() => setLibraryOpen(true)}
          aria-label="Abrir leituras"
          title="Abrir leituras"
        >
          <Books size={18} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="focus-home-library-button start-play-button"
          onClick={() => setSummaryHidden((value) => !value)}
          aria-pressed={summaryHidden === true}
          aria-label={summaryHidden === true ? 'Mostrar barra de progresso' : 'Ocultar barra de progresso'}
          title={summaryHidden === true ? 'Mostrar barra de progresso' : 'Ocultar barra de progresso'}
        >
          {summaryHidden === true ? <EyeSlash size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
        </button>
      </div>
      {linkedBookItem?.book && <BookSuggestions />}
    </>
  ) : null;

  return (
    <section className="focus-home-today-list" aria-label={period === 'semana' ? 'Tarefas desta semana' : 'Tarefas de hoje'}>
      <FocusPlanner
        items={Array.isArray(planItems) ? planItems : []}
        setItems={setPlanItems}
        sessions={sessions}
        selectedIds={selectedIds}
        setSelectedIds={setSelectedIds}
        disabled={false}
        askCompleteId={askCompleteId}
        onResolveAsk={onResolveAsk}
        onDateChange={onDateChange}
        fixedPeriod={view === 'week' ? 'semana' : view === 'today' ? 'dia' : view ? '' : period}
        fixedFilter={['priority', 'recurring', 'completed'].includes(view) ? view : ''}
        pageTitle={pageTitle}
        topContent={bookCard}
        summaryHidden={summaryHidden === true}
      />
      {linkTaskId && (
        <VincularLivroSheet
          onClose={() => setLinkTaskId(null)}
          onConfirm={(book) => {
            setFocusGoals((previous) => {
              const goals = Array.isArray(previous) ? previous : [];
              const exists = goals.some((goal) => (
                String(goal?.name || '').toLocaleLowerCase('pt-BR')
                === book.title.toLocaleLowerCase('pt-BR')
              ));
              return exists ? goals : [...goals, {
                id: `book-goal-${book.id}`,
                name: book.title,
                color: book.coverColor || '#ff7015',
              }];
            });
            setPlanItems((previous) => (
              (Array.isArray(previous) ? previous : []).map((item) => (
                item.id === linkTaskId
                  ? { ...item, title: book.title, book: { ...book, reference: book.reference || '' } }
                  : item.book
                    ? { ...item, title: item.title === item.book.title ? 'atividade de leitura' : item.title, book: undefined }
                  : item
              ))
            ));
            setLinkTaskId(null);
          }}
        />
      )}
      <BookLibrarySheet open={libraryOpen} onClose={() => setLibraryOpen(false)} />
    </section>
  );
}
