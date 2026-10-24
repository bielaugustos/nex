import React from 'react';
import CloudRecordReview from './CloudRecordReview32_3_9.jsx';
import { canReviewInCloud, noteReviewDraft } from '../lib/cloudReviewEligibility32_3_10.js';
import { scopedStorage } from '../lib/accountStorage32_3_3.js';
import { Plus, X } from '@phosphor-icons/react';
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
  const [expanded, setExpanded] = React.useState(false);
  const [error, setError] = React.useState('');
  const [draftStatus, setDraftStatus] = React.useState('');
  const [hasNewDraft, setHasNewDraft] = React.useState(() => Boolean(readDraft(null)));

  const reset = () => {
    setEditingId(null);
    setTitle('');
    setBody('');
    setError('');
    setDraftStatus('');
    onEditingChange?.(null);
  };

  const restoreNew = () => {
    const draft = readDraft(null);
    setEditingId(null);
    setTitle(draft?.title || '');
    setBody(draft?.body || '');
    setDraftStatus(draft ? 'Rascunho recuperado neste dispositivo.' : '');
    setExpanded(true);
    setError('');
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
    setExpanded(true);
  }, [editingEntry]);

  const changeField = (field, value) => {
    const next = { title: field === 'title' ? value : title, body: field === 'body' ? value : body };
    setTitle(next.title);
    setBody(next.body);
    const persisted = writeDraft(editingId, next);
    setDraftStatus(persisted
      ? 'Rascunho guardado neste dispositivo.'
      : 'Não foi possível guardar o rascunho neste dispositivo.');
    if (!editingId) setHasNewDraft(true);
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
      if (!editingId) setHasNewDraft(false);
      setExpanded(false);
      reset();
      onSaved?.();
    } catch (cause) {
      setError(cause.message);
    }
  };

  const cancelEditing = () => {
    clearDraft(editingId);
    setExpanded(false);
    reset();
    onEditingCancelled?.();
  };

  const discardNewDraft = () => {
    clearDraft(null);
    setHasNewDraft(false);
    setTitle('');
    setBody('');
    setDraftStatus('Rascunho descartado.');
    setError('');
  };

  return (
    <section ref={sectionRef} className="diary-notes" aria-label="Anotações pessoais">
      <div className="diary-notes-heading">
        <div>
          <h3>ANOTAÇÕES</h3>
          <p>Ideias e reflexões fora das sessões de foco.</p>
        </div>
        <button
          type="button"
          className="primary nexo-welcome-start-button nexo-welcome-neobrutalist-button diary-notes-toggle"
          onClick={() => {
            if (expanded) {
              setExpanded(false);
              reset();
            } else {
              restoreNew();
            }
          }}
          aria-expanded={expanded}
          aria-label={expanded ? 'Fechar' : hasNewDraft ? 'Continuar rascunho' : 'Nova anotação'}
          title={expanded ? 'Fechar' : hasNewDraft ? 'Continuar rascunho' : 'Nova anotação'}
        >
          <span className="nexo-welcome-neobrutalist-icon nexo-welcome-neobrutalist-icon-small">
            {expanded ? <X size={11} aria-hidden="true" /> : <Plus size={11} aria-hidden="true" />}
          </span>
        </button>
      </div>
      {expanded && (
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
              {editingId ? 'Salvar alterações' : 'Salvar anotação'}
            </button>
            {editingId ? (
              <button
                type="button"
                className="primary nexo-welcome-neobrutalist-button diary-notes-cancel"
                onClick={cancelEditing}
              >
                Cancelar edição
              </button>
            ) : (hasNewDraft && (
              <button
                type="button"
                className="primary nexo-welcome-neobrutalist-button diary-notes-discard-draft"
                onClick={discardNewDraft}
              >
                Descartar rascunho
              </button>
            ))}
          </div>
        </form>
      )}
    </section>
  );
}
