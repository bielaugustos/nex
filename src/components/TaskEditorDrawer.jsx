import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowCounterClockwise, ArrowDown, CaretDown, ListBullets, TextB, TextItalic, TextStrikethrough, X,
} from '@phosphor-icons/react';
import DurationStepper from './DurationStepper.jsx';

const focusableSelector = 'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [href], [tabindex]:not([tabindex="-1"])';

export default function TaskEditorDrawer({
  open,
  editingId,
  editorValues,
  error,
  priorities,
  decks = [],
  onClose,
  onSubmit,
  onFieldChange,
}) {
  const drawerRef = useRef(null);
  const notesRef = useRef(null);
  const previouslyFocusedRef = useRef(null);
  const [subtaskText, setSubtaskText] = React.useState('');
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return undefined;
    previouslyFocusedRef.current = document.activeElement;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    requestAnimationFrame(() => {
      drawerRef.current?.querySelector('input:not([type="radio"])')?.focus();
    });

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key !== 'Tab') return;
      const focusable = [...(drawerRef.current?.querySelectorAll(focusableSelector) || [])];
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      document.removeEventListener('keydown', handleKeyDown);
      previouslyFocusedRef.current?.focus?.();
    };
  }, [open]);

  if (!open) return null;

  const applyNotesShortcut = (type) => {
    const textarea = notesRef.current;
    if (!textarea) return;

    const value = textarea.value;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = value.slice(start, end);
    const shortcut = {
      bold: ['**', '**'],
      italic: ['*', '*'],
      strike: ['~~', '~~'],
    }[type];

    if (type === 'bullets') {
      const replacement = selected
        ? selected.split('\n').map((line) => `• ${line}`).join('\n')
        : '• ';
      const nextValue = `${value.slice(0, start)}${replacement}${value.slice(end)}`;
      const nextCursor = start + replacement.length;
      onFieldChange('notes', nextValue);
      requestAnimationFrame(() => {
        textarea.focus();
        textarea.setSelectionRange(nextCursor, nextCursor);
      });
      return;
    }

    const [prefix, suffix] = shortcut;
    const replacement = `${prefix}${selected || 'texto'}${suffix}`;
    const nextValue = `${value.slice(0, start)}${replacement}${value.slice(end)}`;
    const selectionStart = start + prefix.length;
    const selectionEnd = selectionStart + (selected ? selected.length : 5);
    onFieldChange('notes', nextValue);
    requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(selectionStart, selectionEnd);
    });
  };

  return createPortal((
    <div
      className="nexo-task-editor-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        ref={drawerRef}
        className="nexo-task-editor-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="nexo-task-editor-title"
      >
        <span className="nexo-task-editor-drawer-handle" aria-hidden="true" />
        <button
          className="nexo-task-editor-drawer-close"
          type="button"
          aria-label="Fechar editor de tarefa"
          title="Fechar"
          onClick={onClose}
        >
          <ArrowDown size={18} weight="bold" aria-hidden="true" />
        </button>
        <form className="nexo-task-editor" onSubmit={onSubmit}>
          <div className="nexo-task-editor-heading">
            <h2 id="nexo-task-editor-title">{editingId ? 'editar tarefa' : 'nova tarefa'}</h2>
            <p>{editingId ? 'ajuste os detalhes da atividade.' : 'defina um nome para começar.'}</p>
          </div>
          <label>
            Título
            <input
              className="nexo-task-title-input"
              value={editorValues.title}
              onChange={(event) => onFieldChange('title', event.target.value)}
              maxLength="120"
              placeholder="ex: exercicios de matemática"
              required
            />
          </label>
          <div className="nexo-task-editor-row nexo-task-date-row">
            <label className="nexo-task-duration">
              Duração
              <DurationStepper
                value={editorValues.targetMinutes}
                min={0}
                max={480}
                onChange={(value) => onFieldChange('targetMinutes', value)}
              />
            </label>
            <fieldset className="nexo-task-priority">
              <legend>Prioridade</legend>
              {priorities.map(([value, label]) => (
                <label key={value}>
                  <input
                    type="radio"
                    name="task-priority"
                    value={value}
                    checked={editorValues.priority === value}
                    onChange={(event) => onFieldChange('priority', event.target.value)}
                  />
                  <span>{label}</span>
                </label>
              ))}
            </fieldset>
          </div>
          <div className="nexo-task-editor-row nexo-task-schedule-row">
            <label className={`nexo-task-date-field${editorValues.undated ? ' is-undated' : ''}`}>
              <span>Data</span>
              <input
                type="date"
                value={editorValues.date || ''}
                onChange={(event) => onFieldChange('date', event.target.value)}
                required={!editorValues.undated}
              />
            </label>
            <label className="nexo-task-undated">
              <input
                className={`nexo-task-circular-check${editorValues.undated ? ' is-completed' : ''}`}
                type="checkbox"
                checked={Boolean(editorValues.undated)}
                onChange={(event) => {
                  const undated = event.target.checked;
                  onFieldChange('undated', undated);
                  if (undated) {
                    onFieldChange('date', '');
                    onFieldChange('startTime', '');
                    onFieldChange('repeat', '');
                  }
                }}
              />
              <span>sem data</span>
            </label>
          </div>
          <div className="nexo-task-editor-row nexo-task-time-row">
            <label>
              Horário
              <input
                type="time"
                value={editorValues.startTime || ''}
                disabled={Boolean(editorValues.undated)}
                onChange={(event) => onFieldChange('startTime', event.target.value)}
              />
            </label>
            <label>
              Repetir
              <span className="nexo-task-select-control">
                <select
                  value={editorValues.repeat || ''}
                  disabled={Boolean(editorValues.undated)}
                  onChange={(event) => onFieldChange('repeat', event.target.value)}
                >
                  <option value="">nunca</option>
                  <option value="diaria">todo dia</option>
                  <option value="semanal">toda semana</option>
                  <option value="mensal">todo mês</option>
                </select>
                <CaretDown className="nexo-task-select-icon" size={15} weight="bold" aria-hidden="true" />
              </span>
            </label>
            {decks.length > 0 && (
              <label>
                Deck de flashcards
                <span className="nexo-task-select-control">
                  <select
                    value={editorValues.deckId || ''}
                    onChange={(event) => onFieldChange('deckId', event.target.value)}
                  >
                    <option value="">nenhum</option>
                    {decks.map((deck) => <option key={deck.id} value={deck.id}>{deck.name}</option>)}
                  </select>
                  <CaretDown className="nexo-task-select-icon" size={15} weight="bold" aria-hidden="true" />
                </span>
              </label>
            )}
          </div>
          <label>
            Etiquetas
            <input
              className="nexo-task-tags-input"
              value={editorValues.tagsText || ''}
              onChange={(event) => onFieldChange('tagsText', event.target.value)}
              placeholder="#escrita #estudo"
              aria-label="Etiquetas"
            />
          </label>
          <div className="nexo-task-subtasks">
            <span>Subtarefas</span>
            <ul>
              {(editorValues.subtasks || []).map((subtask, index) => (
                <li key={subtask.id || index}>
                  <label>
                    <input
                      className={`nexo-task-circular-check${subtask.done ? ' is-completed' : ''}`}
                      type="checkbox"
                      checked={Boolean(subtask.done)}
                      onChange={() => onFieldChange('subtasks', editorValues.subtasks.map((current, position) => (
                        position === index ? { ...current, done: !current.done } : current
                      )))}
                    />
                    <span>{subtask.title}</span>
                  </label>
                  <button
                    type="button"
                    aria-label={`Remover subtarefa ${subtask.title}`}
                    onClick={() => onFieldChange('subtasks', editorValues.subtasks.filter((_, position) => position !== index))}
                  >
                    <X size={12} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
            <input
              className="nexo-task-subtask-input"
              value={subtaskText}
              maxLength="120"
              placeholder="+ subtarefa (enter para adicionar)"
              aria-label="Nova subtarefa"
              onChange={(event) => setSubtaskText(event.target.value)}
              onKeyDown={(event) => {
                if (event.key !== 'Enter') return;
                event.preventDefault();
                const title = subtaskText.trim();
                if (!title) return;
                onFieldChange('subtasks', [...(editorValues.subtasks || []), { title, done: false }]);
                setSubtaskText('');
              }}
            />
          </div>
          <label>
            Notas
            <div className="nexo-task-notes-editor">
              <div className="nexo-task-notes-toolbar" role="toolbar" aria-label="Atalhos de formatação das notas">
                <button
                  type="button"
                  aria-label="Aplicar negrito"
                  title="Negrito"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => applyNotesShortcut('bold')}
                >
                  <TextB size={16} weight="bold" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Aplicar itálico"
                  title="Itálico"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => applyNotesShortcut('italic')}
                >
                  <TextItalic size={16} weight="bold" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Aplicar tachado"
                  title="Tachado"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => applyNotesShortcut('strike')}
                >
                  <TextStrikethrough size={16} weight="bold" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Inserir lista com marcadores"
                  title="Lista com marcadores"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => applyNotesShortcut('bullets')}
                >
                  <ListBullets size={16} weight="bold" aria-hidden="true" />
                </button>
              </div>
              <textarea
                ref={notesRef}
                value={editorValues.notes}
                onChange={(event) => onFieldChange('notes', event.target.value)}
                maxLength="2000"
                placeholder="conte um pouco mais sobre o assunto..."
              />
            </div>
          </label>
          {error && <p className="nexo-task-editor-error" role="alert">{error}</p>}
          <div className="nexo-task-editor-actions">
            <button type="button" className="secondary" onClick={onClose}>
              <ArrowCounterClockwise size={21} aria-hidden="true" />
              Descartar
            </button>
            <button type="submit" className="primary start">
              {editingId ? 'Salvar' : 'Criar tarefa'}
            </button>
          </div>
        </form>
      </section>
    </div>
  ), document.body);
}
