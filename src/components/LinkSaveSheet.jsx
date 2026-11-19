import React from 'react';
import Modal from './Modal';
import { REMINDERS, collectionLabel } from '../models/link.js';

const REMINDER_LABELS = { hoje: 'hoje', amanha: 'amanhã', 'proximo-foco': 'no próximo foco' };

export default function LinkSaveSheet({
  sheet, collections, nameOf, onChange, onSubmit, onMoveDuplicate, onClose,
}) {
  return (
    <Modal open={Boolean(sheet)} title="salvar link" variant="drawer" closeIcon="caret" className="links-save-drawer" onClose={onClose}>
      {sheet && (
        <form className="links-sheet" onSubmit={onSubmit}>
          <h2>salvar link</h2>
          <label>
            link
            <input
              className="links-save-url-input"
              type="text"
              inputMode="url"
              placeholder="https://site.com/artigo"
              value={sheet.url}
              onChange={(event) => onChange({ url: event.target.value })}
              autoFocus
            />
          </label>
          <label>
            coleção
            <select className="links-save-collection-select" value={sheet.collectionId} onChange={(event) => onChange({ collectionId: event.target.value })}>
              <option value="">sem pasta</option>
              {collections.map((item) => (
                <option key={item.id} value={item.id}>{collectionLabel(collections, item)}</option>
              ))}
            </select>
          </label>
          <label>
            etiquetas
            <input type="text" placeholder="#react #estudo" value={sheet.tags} onChange={(event) => onChange({ tags: event.target.value })} />
          </label>
          <label>
            nota
            <input type="text" maxLength={500} value={sheet.note} onChange={(event) => onChange({ note: event.target.value })} />
          </label>
          <fieldset>
            <legend>lembrar</legend>
            {REMINDERS.map((value) => (
              <label key={value} className="links-radio">
                <input
                  className={`nexo-task-circular-check${sheet.remindAt === value ? ' is-completed' : ''}`}
                  type="radio"
                  name="link-remind"
                  checked={sheet.remindAt === value}
                  onChange={() => onChange({ remindAt: value })}
                  onClick={() => onChange({ remindAt: sheet.remindAt === value ? null : value })}
                />
                {REMINDER_LABELS[value]}
              </label>
            ))}
            {sheet.remindAt && (
              <button type="button" className="links-text-btn links-no-reminder-button" onClick={() => onChange({ remindAt: null })}>sem lembrete</button>
            )}
          </fieldset>
          {sheet.duplicate && (
            <p className="links-dup" role="alert">
              {`já salvo em ${nameOf(sheet.duplicate.collectionId)}. `}
              <button type="button" className="links-text-btn" onClick={onMoveDuplicate}>mover para cá</button>
            </p>
          )}
          <button type="submit" className="links-save">salvar</button>
        </form>
      )}
    </Modal>
  );
}
