import React from 'react';
import { Check, Trash } from '@phosphor-icons/react';
import { focusColors } from './focusColors';

export default function GoalSettingsDialog({ goals, onSave, onClose }) {
  const [draft, setDraft] = React.useState(() => goals.map((item) => ({ ...item })));

  const update = (index, field, value) => {
    setDraft((items) => items.map((item, itemIndex) => (
      itemIndex === index ? { ...item, [field]: value } : item
    )));
  };

  return (
    <>
      <h2>Ajustar objetivos</h2>
      {draft.length === 0 ? (
        <p className="focus-settings-empty">Crie um objetivo personalizado para editá-lo aqui.</p>
      ) : (
        <div className="focus-settings-list">
          {draft.map((item, index) => (
            <div className="focus-settings-item" key={`${item.id}-${index}`}>
              <div className="focus-settings-fields goal-settings-fields">
                <input
                  value={item.name}
                  aria-label="Nome do objetivo"
                  onChange={(event) => update(index, 'name', event.target.value)}
                />
                <div className="focus-settings-colors" aria-label="Cor do objetivo">
                  {focusColors.map(({ name, value }) => (
                    <button
                      type="button"
                      key={name}
                      className={item.color === value ? 'selected' : ''}
                      style={{ '--focus-color': value }}
                      aria-label={name}
                      title={name}
                      onClick={() => update(index, 'color', value)}
                    />
                  ))}
                </div>
              </div>
              <div className="focus-settings-actions">
                <button type="button" onClick={() => setDraft((items) => items.filter((_, itemIndex) => itemIndex !== index))} aria-label="Excluir objetivo">
                  <Trash size={15} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
      <button
        className="primary focus-settings-save nexo-welcome-start-button nexo-welcome-neobrutalist-button"
        onClick={() => { onSave(draft); onClose(); }}
      >
        Salvar ajustes
        <span className="nexo-welcome-neobrutalist-icon nexo-welcome-neobrutalist-icon-small">
          <Check size={11} aria-hidden="true" />
        </span>
      </button>
    </>
  );
}
