import React from 'react';
import { BookOpen, Books } from '@phosphor-icons/react';
import FocusPlanner from './FocusPlanner.jsx';
import BookTaskCard from '../features/booksnote/BookTaskCard.jsx';
import VincularLivroSheet from '../features/booksnote/VincularLivroSheet.jsx';
import BookLibrarySheet from '../features/booksnote/BookLibrarySheet.jsx';
import { useStored } from '../hooks/useStored.js';
import { createPlanItem, localDate } from '../models/plan.js';

export default function FocusTodayTasks({
  planItems = [], setPlanItems, sessions = [], selectedIds = [], setSelectedIds, askCompleteId = null,
  onResolveAsk, onDateChange, period = 'dia', view = '',
  pageTitle = null,
}) {
  const [linkTaskId, setLinkTaskId] = React.useState(null);
  const [libraryOpen, setLibraryOpen] = React.useState(false);
  const [, setFocusGoals] = useStored('focus-goals', []);
  const today = localDate();
  const isTodayView = view === '' || view === 'today';
  const visibleItems = isTodayView
    ? (Array.isArray(planItems) ? planItems : []).filter((item) => item?.date === today)
    : [];
  const linkedBookItem = visibleItems.find((item) => item.book) || null;
  const bookCardItem = linkedBookItem || visibleItems[0] || null;

  const openBookLink = () => {
    if (bookCardItem) {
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
            task.id === bookCardItem.id ? { ...task, completed: !task.completed } : task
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
    </div>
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
