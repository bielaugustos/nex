import React from 'react';
import CloudRecordReview from './CloudRecordReview32_3_9.jsx';
import { canReviewInCloud, noteReviewDraft } from '../lib/cloudReviewEligibility32_3_10.js';
import { scopedStorage } from '../lib/accountStorage32_3_3.js';
import {
  ArrowBendUpLeft, ArrowRight, CalendarBlank, ChatTeardrop, Check, CheckSquare, Copy, MagnifyingGlass, TerminalWindow, Trash, X,
} from '@phosphor-icons/react';
import useMessageBubbleActions from '../hooks/useMessageBubbleActions.js';
import '../styles/diaryNotes.css';
import { createDiaryEntry, updateDiaryEntry } from '../lib/diaryEntries.js';
import { createPlanItem, localDate } from '../models/plan.js';
import TextLoop from './TextLoop.jsx';

const DRAFT_PREFIX = 'nexo:diary-draft:v1:';
const draftKey = (id) => `${DRAFT_PREFIX}${id || 'new'}`;
const HELP_GUIDE = [
  ['/tarefas [nome]', 'cria uma tarefa no planejamento com 25 min e prioridade média.'],
  ['/filtros [opção]', 'filtra o histórico por todos, tarefas, concluídas, pendentes, hoje ou ontem.'],
  ['/instruções', 'mostra este guia de uso dos atalhos.'],
];

function readDraft(id) {
  try {
    const raw = scopedStorage(window.localStorage).getItem(draftKey(id));
    if (!raw) return null;
    const data = JSON.parse(raw);
    return typeof data.title === 'string' && typeof data.body === 'string' ? data : null;
  } catch {
    return null;
  }
}

function writeDraft(id, value) {
  try {
    scopedStorage(window.localStorage).setItem(draftKey(id), JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function clearDraft(id) {
  try {
    scopedStorage(window.localStorage).removeItem(draftKey(id));
  } catch {
    // Local storage may be unavailable.
  }
}

export default function DiaryNotes({
  entries,
  setEntries,
  editingEntry = null,
  onEditingChange,
  onSaved,
  onEditingCancelled,
  sectionRef,
  cloudUserId = null,
  planItems = [],
  setPlanItems = () => {},
  onOpenPlanning,
  focusMessageId = null,
}) {
  const [editingId, setEditingId] = React.useState(null);
  const [editingMessageId, setEditingMessageId] = React.useState(null);
  const [title, setTitle] = React.useState('');
  const [body, setBody] = React.useState('');
  const [error, setError] = React.useState('');
  const [draftStatus, setDraftStatus] = React.useState('');
  const [historyQuery, setHistoryQuery] = React.useState('');
  const [activeTool, setActiveTool] = React.useState('message');
  const [messageDraft, setMessageDraft] = React.useState('');
  const [activeMessageFilter, setActiveMessageFilter] = React.useState('todos');
  const [copiedMessageId, setCopiedMessageId] = React.useState(null);
  const [replyingTo, setReplyingTo] = React.useState(null);
  const [replyMessageIds, setReplyMessageIds] = React.useState(() => new Set());
  const [selectedMessageIds, setSelectedMessageIds] = React.useState(() => new Set());
  const [highlightedMessageId, setHighlightedMessageId] = React.useState(null);
  const [showScrollToEnd, setShowScrollToEnd] = React.useState(false);
  const [isHistoryMaximized, setIsHistoryMaximized] = React.useState(false);
  const messageInputRef = React.useRef(null);
  const messageTextareaRef = React.useRef(null);
  const historyRef = React.useRef(null);
  const messageRefs = React.useRef(new Map());
  const {
    closeMessageActions,
    isMessageActionsVisible,
    toggleMessageActions,
  } = useMessageBubbleActions();

  const scrollHistoryToEnd = React.useCallback((behavior = 'smooth') => {
    const history = historyRef.current;
    if (!history) return;
    history.scrollTo({ top: history.scrollHeight, behavior });
    setShowScrollToEnd(false);
  }, []);

  const reset = () => {
    setEditingId(null);
    setEditingMessageId(null);
    setTitle('');
    setBody('');
    setError('');
    setDraftStatus('');
    onEditingChange?.(null);
  };

  React.useEffect(() => {
    if (!editingEntry) return;
    setActiveTool('message');
    setEditingMessageId(editingEntry.id);
    setMessageDraft(editingEntry.body || '');
    setError('');
    window.requestAnimationFrame(() => {
      messageRefs.current.get(editingEntry.id)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      messageInputRef.current?.focus();
    });
  }, [editingEntry]);

  React.useEffect(() => {
    if (!focusMessageId) return undefined;
    setActiveTool('message');
    setHistoryQuery('');
    setHighlightedMessageId(focusMessageId);
    const frame = window.requestAnimationFrame(() => {
      messageRefs.current.get(focusMessageId)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [focusMessageId]);

  React.useEffect(() => {
    if (!highlightedMessageId) return undefined;
    const clearHighlightOutsideMessage = (event) => {
      if (!event.target.closest('.diary-notes-message')) setHighlightedMessageId(null);
    };
    document.addEventListener('pointerdown', clearHighlightOutsideMessage);
    return () => document.removeEventListener('pointerdown', clearHighlightOutsideMessage);
  }, [highlightedMessageId]);

  React.useEffect(() => {
    if (activeTool !== 'message') return;
    const textarea = messageTextareaRef.current;
    if (!textarea) return;
    textarea.style.height = 'auto';
    textarea.style.height = `${Math.min(textarea.scrollHeight, 140)}px`;
    textarea.style.overflowY = textarea.scrollHeight > 140 ? 'auto' : 'hidden';
  }, [activeTool, messageDraft]);

  React.useEffect(() => {
    if (!isHistoryMaximized) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isHistoryMaximized]);

  const changeField = (field, value) => {
    const next = { title: field === 'title' ? value : title, body: field === 'body' ? value : body };
    setTitle(next.title);
    setBody(next.body);
    const persisted = writeDraft(editingId, next);
    setDraftStatus(persisted
      ? 'Rascunho guardado neste dispositivo.'
      : 'Não foi possível guardar o rascunho neste dispositivo.');
    setError('');
  };

  const save = (event) => {
    event.preventDefault();
    try {
      if (editingId) {
        setEntries((previous) => updateDiaryEntry(previous, editingId, { title, body }));
      } else {
        setEntries((previous) => [createDiaryEntry({ title, body }), ...previous]);
      }
      clearDraft(editingId);
      reset();
      onSaved?.();
    } catch (cause) {
      setError(cause.message);
    }
  };

  const cancelEditing = () => {
    clearDraft(editingId);
    reset();
    onEditingCancelled?.();
  };

  const sendMessage = (event) => {
    event.preventDefault();
    const body = messageDraft.trim();
    if (!body) return;
    if (editingMessageId) {
      setEntries((previous) => updateDiaryEntry(previous, editingMessageId, { body }));
      setError('');
      setMessageDraft('');
      setEditingMessageId(null);
      onEditingChange?.(null);
      onSaved?.();
      return;
    }
    if (body.toLocaleLowerCase('pt-BR') === '/instruções') {
      const helpEntry = {
        ...createDiaryEntry({
          title: 'instruções',
          body: 'Digite um atalho no campo de mensagem e pressione Enter para executar.',
        }),
        messageType: 'help',
      };
      setEntries((previous) => [helpEntry, ...previous]);
      setError('');
      setReplyingTo(null);
      setMessageDraft('');
      onSaved?.();
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => scrollHistoryToEnd());
      });
      return;
    }
    const filterCommand = body.match(/^\/filtros(?:\s+([a-záàâãéêíóôõúç]+))?$/i);
    const filterOptions = ['todos', 'tarefas', 'concluidas', 'pendentes', 'hoje', 'ontem'];
    if (filterCommand) {
      const filter = filterCommand[1]?.toLocaleLowerCase('pt-BR');
      if (!filter || !filterOptions.includes(filter)) {
        setError('Escolha um filtro: todos, tarefas, concluidas, pendentes, hoje ou ontem.');
        return;
      }
      setActiveMessageFilter(filter);
      setError('');
      setMessageDraft('');
      return;
    }
    const taskCommand = body.match(/^\/tarefas(?:\s+(.+))?$/i);
    const taskTitle = taskCommand
      ? taskCommand[1]?.trim() || ''
      : body.startsWith('/') ? body.slice(1).trim() : '';
    if (taskCommand && !taskTitle) {
      setError('Digite o nome da tarefa após /tarefas.');
      return;
    }
    let task = null;
    if (taskTitle) {
      try {
        task = createPlanItem({
          title: taskTitle,
          date: localDate(),
          targetMinutes: 0,
          priority: 'media',
        });
        setPlanItems((previous) => [...previous, task]);
      } catch (cause) {
        setError(cause.message);
        return;
      }
    }
    const newEntry = {
      ...createDiaryEntry({ title: task ? 'tarefa' : 'mensagem', body: task?.title || body }),
      replyToId: replyingTo?.id || null,
      ...(task ? {
        taskId: task.id,
        taskDate: task.date,
        taskTargetMinutes: task.targetMinutes,
        taskPriority: task.priority,
      } : {}),
    };
    setEntries((previous) => [newEntry, ...previous]);
    if (replyingTo) {
      setReplyMessageIds((previous) => new Set(previous).add(newEntry.id));
    }
    setError('');
    setReplyingTo(null);
    setMessageDraft('');
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => scrollHistoryToEnd());
    });
  };

  const copyMessage = async (entry) => {
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard indisponível.');
      const timestamp = entry.createdAt
        ? new Date(entry.createdAt).toLocaleString('pt-BR', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        })
        : '';
      await navigator.clipboard.writeText(timestamp ? `${entry.body}\n${timestamp}` : entry.body);
      setCopiedMessageId(entry.id);
      window.setTimeout(() => setCopiedMessageId(null), 1400);
    } catch {
      setError('Não foi possível copiar a mensagem.');
    }
  };

  const replyToMessage = (entry) => {
    setReplyingTo(entry);
    setActiveTool('message');
    window.requestAnimationFrame(() => messageInputRef.current?.focus());
  };

  const cancelMessageEditing = () => {
    setMessageDraft('');
    setEditingMessageId(null);
    onEditingChange?.(null);
    onEditingCancelled?.();
  };

  const goToOriginalMessage = (messageId) => {
    setHistoryQuery('');
    setActiveTool('search');
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        messageRefs.current.get(messageId)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setHighlightedMessageId(messageId);
        window.setTimeout(() => setHighlightedMessageId(null), 1400);
      });
    });
  };

  const deleteMessage = (entryId) => {
    if (!window.confirm('Excluir esta mensagem?')) return;
    setEntries((previous) => previous.filter((entry) => entry.id !== entryId));
    closeMessageActions();
  };

  const toggleMessageSelection = (entryId) => {
    setSelectedMessageIds((previous) => {
      const next = new Set(previous);
      if (next.has(entryId)) next.delete(entryId);
      else next.add(entryId);
      return next;
    });
  };

  const selectAllMessages = () => {
    setSelectedMessageIds(new Set(entries.map((entry) => entry.id)));
  };

  const clearMessageSelection = () => {
    setSelectedMessageIds(new Set());
  };

  const deleteSelectedMessages = () => {
    if (!selectedMessageIds.size) return;
    if (!window.confirm(`Excluir ${selectedMessageIds.size} mensagens?`)) return;
    setEntries((previous) => previous.filter((entry) => !selectedMessageIds.has(entry.id)));
    clearMessageSelection();
    closeMessageActions();
  };

  const copySelectedMessages = async () => {
    const selectedEntries = entries
      .filter((entry) => selectedMessageIds.has(entry.id))
      .reverse();
    if (!selectedEntries.length) return;
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard indisponível.');
      const content = selectedEntries.map((entry) => {
        const timestamp = entry.createdAt
          ? new Date(entry.createdAt).toLocaleString('pt-BR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          })
          : '';
        return timestamp ? `${entry.body}\n${timestamp}` : entry.body;
      }).join('\n\n');
      await navigator.clipboard.writeText(content);
      setCopiedMessageId('selected');
      window.setTimeout(() => setCopiedMessageId(null), 1400);
    } catch {
      setError('Não foi possível copiar as mensagens.');
    }
  };

  const normalizedHistoryQuery = historyQuery.trim().toLocaleLowerCase('pt-BR');
  const showCommandSuggestion = activeTool === 'message'
    && (messageDraft === '/' || /^\/(?:tarefas|filtros|instruções)(?:\s*)?$/i.test(messageDraft));
  const showFilterOptions = activeTool === 'message'
    && (messageDraft === '/' || /^\/filtros\s*$/i.test(messageDraft));
  const toggleTaskCompleted = (taskId) => {
    setPlanItems((previous) => previous.map((item) => (
      item.id === taskId ? { ...item, completed: !item.completed } : item
    )));
  };
  const getTaskForEntry = (entry) => planItems.find((item) => item.id === entry.taskId);
  const matchesMessageFilter = (entry) => {
    const task = getTaskForEntry(entry);
    if (activeMessageFilter === 'tarefas') return Boolean(entry.taskId);
    if (activeMessageFilter === 'concluidas') return Boolean(task?.completed);
    if (activeMessageFilter === 'pendentes') return Boolean(entry.taskId) && !task?.completed;
    if (activeMessageFilter === 'hoje') return localDate(entry.createdAt) === localDate();
    if (activeMessageFilter === 'ontem') {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      return localDate(entry.createdAt) === localDate(yesterday);
    }
    return true;
  };
  const visibleHistoryEntries = entries.filter((entry) => {
    if (!matchesMessageFilter(entry)) return false;
    if (activeTool !== 'search') return true;
    if (!normalizedHistoryQuery) return true;
    return [entry.title, entry.body]
      .some((value) => String(value || '').toLocaleLowerCase('pt-BR').includes(normalizedHistoryQuery));
  });
  const hasActiveMessage = visibleHistoryEntries.some((entry) => isMessageActionsVisible(entry.id));

  return (
    <section
      ref={sectionRef}
      className="diary-notes"
      aria-label="Anotações pessoais"
      onClick={(event) => {
        if (
          event.target.closest('.diary-notes-message')
          || event.target.closest('.diary-notes-selection-bar')
          || event.target.closest('.diary-notes-tool-buttons')
          || event.target.closest('.diary-notes-search')
        ) return;
        clearMessageSelection();
      }}
    >
      {activeMessageFilter !== 'todos' && (
        <div className="diary-notes-filter-status">
          filtro: <strong>{activeMessageFilter}</strong>
          <button type="button" onClick={() => setActiveMessageFilter('todos')}>limpar</button>
        </div>
      )}
      <div className="diary-text-loop" aria-hidden="true">
        <TextLoop
          text="notas"
          shape="wave"
          speed={90}
          direction="forward"
          separator="ᝰ"
          curviness={26}
          tilt={0}
          fontSize={12}
          fontWeight={800}
          letterSpacing={2}
          uppercase={false}
          ribbon
          ribbonColor="#ffd23f"
          ribbonWidth={60}
          edgeFade={0}
          cross
          crossAngle={12}
          draggable={false}
          scrollBoost={0}
          outline={false}
          pauseOnHover
        />
      </div>
      {hasActiveMessage && (
        <div className={`diary-notes-selection-bar${isHistoryMaximized ? ' is-maximized' : ''}`}>
          <button type="button" onClick={selectAllMessages} disabled={!visibleHistoryEntries.length}>
            selecionar todos
          </button>
          <button
            type="button"
            className="diary-notes-maximize-button"
            onClick={() => setIsHistoryMaximized((current) => !current)}
            aria-label={isHistoryMaximized ? 'Sair da tela cheia' : 'Maximizar histórico'}
            title={isHistoryMaximized ? 'Sair da tela cheia' : 'Maximizar histórico'}
          >
            {isHistoryMaximized ? 'reduzir' : 'expandir'}
          </button>
          {selectedMessageIds.size > 0 && (
            <>
              <span>{selectedMessageIds.size} selecionada(s)</span>
              <button type="button" onClick={copySelectedMessages}>
                {copiedMessageId === 'selected' ? 'copiadas' : 'copiar'}
              </button>
              <button type="button" onClick={deleteSelectedMessages}>excluir</button>
              <button type="button" onClick={clearMessageSelection}>limpar</button>
            </>
          )}
        </div>
      )}
      <div
        ref={historyRef}
        className={`diary-notes-history${isHistoryMaximized ? ' is-maximized' : ''}${!visibleHistoryEntries.length ? ' is-empty' : ''}`}
        aria-label="Histórico de mensagens"
        onScroll={(event) => {
          const history = event.currentTarget;
          const distanceFromEnd = history.scrollHeight - history.scrollTop - history.clientHeight;
          setShowScrollToEnd(distanceFromEnd > 48);
        }}
      >
        {visibleHistoryEntries.length ? [...visibleHistoryEntries].reverse().map((entry) => (
          <article
            className={`diary-notes-message${replyMessageIds.has(entry.id) || entry.replyToId ? ' is-reply' : ''}${highlightedMessageId === entry.id ? ' is-highlighted' : ''}${selectedMessageIds.has(entry.id) ? ' is-selected' : ''}`}
            key={entry.id}
            tabIndex={0}
            aria-expanded={isMessageActionsVisible(entry.id)}
            onClick={() => {
              setHighlightedMessageId(entry.id);
              toggleMessageActions(entry.id);
            }}
            onKeyDown={(event) => {
              if (event.key !== 'Enter' && event.key !== ' ') return;
              event.preventDefault();
              setHighlightedMessageId(entry.id);
              toggleMessageActions(entry.id);
            }}
            ref={(node) => {
              if (node) messageRefs.current.set(entry.id, node);
              else messageRefs.current.delete(entry.id);
            }}
          >
            {entry.replyToId && (
              <button
                type="button"
                className="diary-notes-message-quote"
                aria-label="Ir para a mensagem original"
                onClick={(event) => {
                  event.stopPropagation();
                  goToOriginalMessage(entry.replyToId);
                }}
              >
                <span>respondendo a</span>
                <p>{entries.find((source) => source.id === entry.replyToId)?.body || 'mensagem original indisponível'}</p>
              </button>
            )}
            {entry.messageType === 'help' ? (
              <div className="diary-notes-help">
                <strong>guia de atalhos</strong>
                <pre>{entry.body}</pre>
                <ol>
                  {HELP_GUIDE.map(([command, description]) => (
                    <li key={command}><code>{command}</code> — {description}</li>
                  ))}
                </ol>
              </div>
            ) : entry.taskId ? (
              <div className="diary-notes-task">
                <div
                  className="diary-notes-task-check"
                  onClick={(event) => event.stopPropagation()}
                >
                  <button
                    type="button"
                    className={`diary-notes-task-checkbox${getTaskForEntry(entry)?.completed ? ' is-completed' : ''}`}
                    role="checkbox"
                    aria-checked={Boolean(getTaskForEntry(entry)?.completed)}
                    onClick={() => toggleTaskCompleted(entry.taskId)}
                    aria-label={`${getTaskForEntry(entry)?.completed ? 'Reabrir' : 'Concluir'} tarefa ${entry.body}`}
                  >
                    {getTaskForEntry(entry)?.completed && <Check size={13} weight="bold" aria-hidden="true" />}
                  </button>
                  <span className={getTaskForEntry(entry)?.completed ? 'is-completed' : ''}>{entry.body}</span>
                </div>
                <small>
                  {getTaskForEntry(entry)?.targetMinutes || entry.taskTargetMinutes} min ·{' '}
                  {getTaskForEntry(entry)?.priority || entry.taskPriority} ·{' '}
                  {getTaskForEntry(entry)?.date || entry.taskDate}
                </small>
                <button
                  type="button"
                  className="diary-notes-task-link"
                  onClick={(event) => {
                    event.stopPropagation();
                    onOpenPlanning?.();
                  }}
                  aria-label="Abrir tarefa no planejamento"
                  title="Abrir no planejamento"
                >
                  <ArrowRight size={12} aria-hidden="true" />
                </button>
              </div>
            ) : <p>{entry.body}</p>}
            <div
              className="diary-notes-message-footer"
              onClick={(event) => event.stopPropagation()}
            >
              {isMessageActionsVisible(entry.id) && (
                <div className="diary-notes-message-actions">
                <button
                  type="button"
                  className="diary-notes-message-select"
                  aria-label={selectedMessageIds.has(entry.id) ? 'Desmarcar mensagem' : 'Selecionar mensagem'}
                  title={selectedMessageIds.has(entry.id) ? 'Desmarcar mensagem' : 'Selecionar mensagem'}
                  onClick={() => toggleMessageSelection(entry.id)}
                >
                  <CheckSquare size={14} weight={selectedMessageIds.has(entry.id) ? 'fill' : 'regular'} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="diary-notes-message-reply"
                  aria-label="Responder mensagem"
                  title="Responder mensagem"
                  onClick={() => replyToMessage(entry)}
                >
                  <ArrowBendUpLeft size={14} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="diary-notes-message-copy"
                  aria-label={copiedMessageId === entry.id ? 'Mensagem copiada' : 'Copiar mensagem'}
                  title={copiedMessageId === entry.id ? 'Mensagem copiada' : 'Copiar mensagem'}
                  onClick={() => copyMessage(entry)}
                >
                  {copiedMessageId === entry.id
                    ? <Check size={14} aria-hidden="true" />
                    : <Copy size={14} aria-hidden="true" />}
                </button>
                <button
                  type="button"
                  className="diary-notes-message-delete"
                  aria-label="Excluir mensagem"
                  title="Excluir mensagem"
                  onClick={() => deleteMessage(entry.id)}
                >
                  <Trash size={15} aria-hidden="true" />
                </button>
                </div>
              )}
              <time dateTime={entry.createdAt ? new Date(entry.createdAt).toISOString() : undefined}>
                {entry.createdAt
                  ? new Date(entry.createdAt).toLocaleTimeString('pt-BR', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })
                  : ''}
              </time>
            </div>
          </article>
        )) : (
          <p className="diary-notes-message diary-notes-message-empty">
            {normalizedHistoryQuery
              ? 'nenhuma mensagem encontrada.'
              : 'seu histórico de mensagens aparecerá aqui.'}
          </p>
        )}
        {showScrollToEnd && visibleHistoryEntries.length > 0 && (
          <button
            type="button"
            className="diary-notes-scroll-to-end"
            onClick={() => scrollHistoryToEnd()}
          >
            ir para o fim
          </button>
        )}
      </div>
      {error && !editingEntry && <p className="diary-notes-error" role="alert">{error}</p>}
      <form className={`diary-notes-search${activeTool === 'message' ? ' is-message' : ''}${!visibleHistoryEntries.length ? ' is-history-empty' : ''}${isHistoryMaximized ? ' is-maximized' : ''}${showCommandSuggestion ? ' has-command-suggestion' : ''}`} role="search" onSubmit={activeTool === 'message' ? sendMessage : (event) => event.preventDefault()}>
        {editingMessageId && (
          <button
            type="button"
            className="diary-notes-message-edit-cancel"
            onClick={cancelMessageEditing}
          >
            cancelar edição
          </button>
        )}
        {activeTool === 'message' ? (
          <textarea
            ref={(node) => {
              messageTextareaRef.current = node;
              messageInputRef.current = node;
            }}
            aria-label="Mensagem para o histórico"
            placeholder={editingMessageId ? 'editar mensagem...' : replyingTo ? 'responder mensagem...' : 'digite uma mensagem...'}
            value={messageDraft}
            rows={1}
            onChange={(event) => setMessageDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Tab' && (messageDraft === '/' || /^\/(?:tarefas|filtros|instruções)\s*$/i.test(messageDraft))) {
                event.preventDefault();
                const shortcuts = ['/tarefas ', '/filtros ', '/instruções'];
                const currentIndex = messageDraft === '/'
                  ? -1
                  : shortcuts.findIndex((shortcut) => new RegExp(`^${shortcut.trim()}\\s*$`, 'i').test(messageDraft));
                const nextIndex = event.shiftKey
                  ? (currentIndex <= 0 ? shortcuts.length - 1 : currentIndex - 1)
                  : (currentIndex + 1) % shortcuts.length;
                setMessageDraft(shortcuts[nextIndex]);
                return;
              }
              if (event.key !== 'Enter' || event.shiftKey) return;
              event.preventDefault();
              event.currentTarget.form?.requestSubmit();
            }}
          />
        ) : (
          <input
            ref={messageInputRef}
            type="search"
            aria-label="Buscar no histórico"
            placeholder="buscar no histórico..."
            value={historyQuery}
            onChange={(event) => setHistoryQuery(event.target.value)}
          />
        )}
        {(activeTool === 'message' ? messageDraft : historyQuery) && (
          <button
            type="button"
            className="diary-notes-search-clear"
            aria-label="Limpar busca"
            onClick={() => (
              editingMessageId
                ? cancelMessageEditing()
                : activeTool === 'message' ? setMessageDraft('') : setHistoryQuery('')
            )}
          >
            <X size={9} aria-hidden="true" />
          </button>
        )}
        {activeTool === 'message' ? (
          <button type="submit" className="diary-notes-search-icon diary-notes-message-submit" aria-label="Enviar mensagem">
            <ChatTeardrop size={12} weight="fill" aria-hidden="true" />
          </button>
        ) : (
          <span className="diary-notes-search-icon diary-notes-search-loupe">
            <MagnifyingGlass size={14} aria-hidden="true" />
          </span>
        )}
      </form>
      {showCommandSuggestion && (
        <p className={`diary-notes-command-suggestion${isHistoryMaximized ? ' is-maximized' : ''}`} role="status">
          atalhos: <strong>/tarefas </strong> [nome da tarefa]
          <span className="diary-notes-command-continuation">
            <strong>/filtros</strong> [todos, hoje, ontem, pendentes, concluidos]
            <span className="diary-notes-command-continuation">
              <strong>/instruções</strong>
            </span>
          </span>
        </p>
      )}
      {showFilterOptions && (
        <div className="diary-notes-filter-options" role="group" aria-label="Filtros de mensagens">
          {['todos', 'tarefas', 'concluidas', 'pendentes', 'hoje', 'ontem'].map((filter) => (
            <button
              type="button"
              key={filter}
              onClick={() => {
                setMessageDraft(`/filtros ${filter}`);
                messageInputRef.current?.focus();
              }}
            >
              {filter}
            </button>
          ))}
        </div>
      )}
      <div className={`diary-notes-tool-buttons${isHistoryMaximized ? ' is-maximized' : ''}`}>
        <button
          type="button"
          className={`diary-notes-message-button ${activeTool === 'message' ? 'is-active' : 'is-secondary'}`}
          aria-pressed={activeTool === 'message'}
          onClick={() => setActiveTool('message')}
        >
          <span>mensagem</span>
          <ChatTeardrop size={12} weight="fill" aria-hidden="true" />
        </button>
        <button
          type="button"
          className={`diary-notes-message-button diary-notes-search-button ${activeTool === 'search' ? 'is-active' : 'is-secondary'}`}
          aria-pressed={activeTool === 'search'}
          onClick={() => setActiveTool('search')}
        >
          <span>buscar</span>
          <MagnifyingGlass size={12} aria-hidden="true" />
        </button>
        <button
          type="button"
          className={`diary-notes-message-button ${activeTool === 'commands' ? 'is-active' : 'is-secondary'}`}
          aria-pressed={activeTool === 'commands'}
          onClick={() => setActiveTool('commands')}
          disabled
        >
          <span>comandos</span>
          <TerminalWindow size={12} aria-hidden="true" />
        </button>
        <button
          type="button"
          className={`diary-notes-message-button ${activeTool === 'calendar' ? 'is-active' : 'is-secondary'}`}
          aria-pressed={activeTool === 'calendar'}
          onClick={() => setActiveTool('calendar')}
          disabled
        >
          <span>agenda</span>
          <CalendarBlank size={12} aria-hidden="true" />
        </button>
      </div>
      {editingEntry && !editingMessageId && (
        <form className="diary-notes-form" onSubmit={save}>
          <label htmlFor="diary-note-title">Título</label>
          <input
            id="diary-note-title"
            className="nexo-welcome-neobrutalist-input"
            value={title}
            onChange={(event) => changeField('title', event.target.value)}
            maxLength={120}
            required
            placeholder="O que você quer registrar?"
          />
          <label htmlFor="diary-note-body">Anotação</label>
          <textarea
            id="diary-note-body"
            className="nexo-welcome-neobrutalist-input"
            value={body}
            onChange={(event) => changeField('body', event.target.value)}
            maxLength={10000}
            rows={5}
            required
            placeholder="Escreva livremente..."
          />
          <p className="diary-notes-draft-status" role="status" aria-live="polite">{draftStatus}</p>
          {error && <p role="alert">{error}</p>}
          {editingId && canReviewInCloud(entries.find((entry) => entry.id === editingId), cloudUserId) && (
            <CloudRecordReview
              key={`${cloudUserId}:${editingId}`}
              category="notes"
              userId={cloudUserId}
              recordId={editingId}
              draft={noteReviewDraft(entries.find((entry) => entry.id === editingId), title, body)}
            />
          )}
          <div className="diary-notes-actions">
            <button type="submit" className="primary nexo-welcome-neobrutalist-button diary-notes-save">
              Salvar alterações
            </button>
            <button
              type="button"
              className="primary nexo-welcome-neobrutalist-button diary-notes-cancel"
              onClick={cancelEditing}
            >
              Cancelar edição
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
