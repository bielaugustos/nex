import React from 'react';
import '../styles/diaryNotes.css';
import { createDiaryEntry, updateDiaryEntry } from '../lib/diaryEntries.js';

export default function DiaryNotes({
  entries,
  setEntries,
  editingEntry = null,
  onEditingChange,
  onSaved,
  onEditingCancelled,
  sectionRef,
}) {
  const [editingId, setEditingId] = React.useState(null);
  const [title, setTitle] = React.useState('');
  const [body, setBody] = React.useState('');
  const [expanded, setExpanded] = React.useState(false);
  const [error, setError] = React.useState('');

  const reset = () => {
    setEditingId(null);
    setTitle('');
    setBody('');
    setError('');
    onEditingChange?.(null);
  };

  React.useEffect(() => {
    if (!editingEntry) return;
    setEditingId(editingEntry.id);
    setTitle(editingEntry.title);
    setBody(editingEntry.body);
    setError('');
    setExpanded(true);
  }, [editingEntry]);

  const save = (event) => {
    event.preventDefault();
    try {
      if (editingId) {
        setEntries((previous) => updateDiaryEntry(previous, editingId, { title, body }));
      } else {
        setEntries((previous) => [createDiaryEntry({ title, body }), ...previous]);
      }
      setExpanded(false);
      reset();
      onSaved?.();
    } catch (cause) {
      setError(cause.message);
    }
  };

  const cancelEditing = () => {
    setExpanded(false);
    reset();
    onEditingCancelled?.();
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
          className="secondary"
          onClick={() => {
            setExpanded((value) => !value);
            reset();
          }}
          aria-expanded={expanded}
        >
          {expanded ? 'Fechar' : 'Nova anotação'}
        </button>
      </div>
      {expanded && (
        <form className="diary-notes-form" onSubmit={save}>
          <label htmlFor="diary-note-title">Título</label>
          <input
            id="diary-note-title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={120}
            required
            placeholder="O que você quer registrar?"
          />
          <label htmlFor="diary-note-body">Anotação</label>
          <textarea
            id="diary-note-body"
            value={body}
            onChange={(event) => setBody(event.target.value)}
            maxLength={10000}
            rows={5}
            required
            placeholder="Escreva livremente..."
          />
          {error && <p role="alert">{error}</p>}
          <div className="diary-notes-actions">
            <button type="submit" className="primary">
              {editingId ? 'Salvar alterações' : 'Salvar anotação'}
            </button>
            {editingId && (
              <button type="button" className="secondary" onClick={cancelEditing}>
                Cancelar edição
              </button>
            )}
          </div>
        </form>
      )}
    </section>
  );
}
