import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowCounterClockwise, ArrowDown, CalendarBlank, CaretDown, X,
} from '@phosphor-icons/react';
import ExpandableTextarea from './ExpandableTextarea.jsx';
import DurationStepper from './DurationStepper.jsx';
import { useStored } from '../hooks/useStored.js';

const focusableSelector = 'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [href], [tabindex]:not([tabindex="-1"])';

const formatMonth = (value) => new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' })
  .format(new Date(`${value}T12:00:00`));
const formatDay = (value) => new Intl.DateTimeFormat('pt-BR', { day: 'numeric', weekday: 'short' })
  .format(new Date(`${value}T12:00:00`));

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
  const [presentation] = useStored('new-focus-presentation', 'modal');
  const boxMode = presentation !== 'drawer';
  const drawerRef = useRef(null);
  const dateInputRef = useRef(null);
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

  return createPortal((
    <div
      className={`nexo-task-editor-overlay${boxMode ? ' is-box' : ''}`}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        ref={drawerRef}
        className={`nexo-task-editor-drawer${boxMode ? ' is-box' : ''}`}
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
          {boxMode
            ? <CaretDown size={18} weight="bold" aria-hidden="true" />
            : <ArrowDown size={18} weight="bold" aria-hidden="true" />}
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
            <div className={`nexo-task-date-field${editorValues.undated ? ' is-undated' : ''}`}>
              <button
                type="button"
                className="nexo-task-date-button"
                aria-label="Escolher data no calendário"
                disabled={Boolean(editorValues.undated)}
                onClick={() => dateInputRef.current?.showPicker?.()}
              >
                <CalendarBlank size={16} weight="bold" aria-hidden="true" />
              </button>
              {editorValues.date && !editorValues.undated && (
                <span className="nexo-task-date-label">
                  <span className="nexo-task-date-month">{formatMonth(editorValues.date)}</span>
                  <span className="nexo-task-date-day">{formatDay(editorValues.date)}</span>
                </span>
              )}
              <input
                ref={dateInputRef}
                className="nexo-task-date-native"
                type="date"
                tabIndex={-1}
                aria-hidden="true"
                value={editorValues.date || ''}
                onChange={(event) => onFieldChange('date', event.target.value)}
                required={!editorValues.undated}
              />
            </div>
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
                    onFieldChange('endTime', '');
                    onFieldChange('repeat', '');
                  }
                }}
              />
              <span>sem data</span>
            </label>
          </div>
          <div className="nexo-task-editor-row nexo-task-time-row">
            <label>
              Início
              <input
                type="time"
                value={editorValues.startTime || ''}
                disabled={Boolean(editorValues.undated)}
                onChange={(event) => onFieldChange('startTime', event.target.value)}
              />
            </label>
            <label>
              Conclusão
              <input
                type="time"
                value={editorValues.endTime || ''}
                disabled={Boolean(editorValues.undated)}
                onChange={(event) => onFieldChange('endTime', event.target.value)}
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
              <ExpandableTextarea
                key={editingId ?? 'new-task'}
                aria-label="Notas da tarefa"
                value={editorValues.notes}
                onChange={(event) => onFieldChange('notes', event.target.value)}
                maxLength="20000"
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
