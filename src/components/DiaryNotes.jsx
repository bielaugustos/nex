import React from 'react';
import CloudRecordReview from './CloudRecordReview32_3_9.jsx';
import { canReviewInCloud, noteReviewDraft } from '../lib/cloudReviewEligibility32_3_10.js';
import { scopedStorage } from '../lib/accountStorage32_3_3.js';
import {
  ArrowBendUpLeft, CalendarBlank, ChatTeardrop, Check, Copy, MagnifyingGlass, TerminalWindow, Trash, X,
} from '@phosphor-icons/react';
import '../styles/diaryNotes.css';
import { createDiaryEntry, updateDiaryEntry } from '../lib/diaryEntries.js';

const DRAFT_PREFIX = 'nexo:diary-draft:v1:';
const draftKey = (id) => `${DRAFT_PREFIX}${id || 'new'}`;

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
}) {
  const [editingId, setEditingId] = React.useState(null);
  const [title, setTitle] = React.useState('');
  const [body, setBody] = React.useState('');
  const [error, setError] = React.useState('');
  const [draftStatus, setDraftStatus] = React.useState('');
  const [historyQuery, setHistoryQuery] = React.useState('');
  const [activeTool, setActiveTool] = React.useState('search');
  const [messageDraft, setMessageDraft] = React.useState('');
  const [copiedMessageId, setCopiedMessageId] = React.useState(null);
  const [replyingTo, setReplyingTo] = React.useState(null);
  const [replyMessageIds, setReplyMessageIds] = React.useState(() => new Set());
  const [highlightedMessageId, setHighlightedMessageId] = React.useState(null);
  const messageInputRef = React.useRef(null);
  const messageRefs = React.useRef(new Map());

  const reset = () => {
    setEditingId(null);
    setTitle('');
    setBody('');
    setError('');
    setDraftStatus('');
    onEditingChange?.(null);
  };

  React.useEffect(() => {
    if (!editingEntry) return;
    const draft = readDraft(editingEntry.id);
    setEditingId(editingEntry.id);
    setTitle(draft?.title ?? editingEntry.title);
    setBody(draft?.body ?? editingEntry.body);
    setDraftStatus(draft ? 'Alterações não salvas recuperadas neste dispositivo.' : '');
    setError('');
  }, [editingEntry]);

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
    const newEntry = {
      ...createDiaryEntry({ title: 'mensagem', body }),
      replyToId: replyingTo?.id || null,
    };
    setEntries((previous) => [newEntry, ...previous]);
    if (replyingTo) {
      setReplyMessageIds((previous) => new Set(previous).add(newEntry.id));
    }
    setReplyingTo(null);
    setMessageDraft('');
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
  };

  const normalizedHistoryQuery = historyQuery.trim().toLocaleLowerCase('pt-BR');
  const visibleHistoryEntries = entries.filter((entry) => {
    if (!normalizedHistoryQuery) return true;
    return [entry.title, entry.body]
      .some((value) => String(value || '').toLocaleLowerCase('pt-BR').includes(normalizedHistoryQuery));
  });

  return (
    <section ref={sectionRef} className="diary-notes" aria-label="Anotações pessoais">
      <div className="diary-notes-history" aria-label="Histórico de mensagens">
        {visibleHistoryEntries.length ? [...visibleHistoryEntries].reverse().map((entry) => (
          <article
            className={`diary-notes-message${replyMessageIds.has(entry.id) || entry.replyToId ? ' is-reply' : ''}${highlightedMessageId === entry.id ? ' is-highlighted' : ''}`}
            key={entry.id}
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
                onClick={() => goToOriginalMessage(entry.replyToId)}
              >
                <span>respondendo a</span>
                <p>{entries.find((source) => source.id === entry.replyToId)?.body || 'mensagem original indisponível'}</p>
              </button>
            )}
            <p>{entry.body}</p>
            <div className="diary-notes-message-footer">
              <div className="diary-notes-message-actions">
                <button
                  type="button"
                  className="diary-notes-message-reply"
                  aria-label="Responder mensagem"
                  title="Responder mensagem"
                  onClick={() => replyToMessage(entry)}
                >
                  <ArrowBendUpLeft size={10} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="diary-notes-message-copy"
                  aria-label={copiedMessageId === entry.id ? 'Mensagem copiada' : 'Copiar mensagem'}
                  title={copiedMessageId === entry.id ? 'Mensagem copiada' : 'Copiar mensagem'}
                  onClick={() => copyMessage(entry)}
                >
                  {copiedMessageId === entry.id
                    ? <Check size={10} aria-hidden="true" />
                    : <Copy size={10} aria-hidden="true" />}
                </button>
                <button
                  type="button"
                  className="diary-notes-message-delete"
                  aria-label="Excluir mensagem"
                  title="Excluir mensagem"
                  onClick={() => deleteMessage(entry.id)}
                >
                  <Trash size={10} aria-hidden="true" />
                </button>
              </div>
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
      </div>
      <form className="diary-notes-search" role="search" onSubmit={activeTool === 'message' ? sendMessage : (event) => event.preventDefault()}>
        <input
          ref={messageInputRef}
          type={activeTool === 'message' ? 'text' : 'search'}
          aria-label={activeTool === 'message' ? 'Mensagem para o histórico' : 'Buscar no histórico'}
          placeholder={activeTool === 'message'
            ? replyingTo ? 'responder mensagem...' : 'digite uma mensagem...'
            : 'buscar no histórico...'}
          value={activeTool === 'message' ? messageDraft : historyQuery}
          onChange={(event) => (
            activeTool === 'message'
              ? setMessageDraft(event.target.value)
              : setHistoryQuery(event.target.value)
          )}
        />
        {(activeTool === 'message' ? messageDraft : historyQuery) && (
          <button
            type="button"
            className="diary-notes-search-clear"
            aria-label="Limpar busca"
            onClick={() => (
              activeTool === 'message' ? setMessageDraft('') : setHistoryQuery('')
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
      <div className="diary-notes-tool-buttons">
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
      {editingEntry && (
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
