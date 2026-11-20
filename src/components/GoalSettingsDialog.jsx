import React from 'react';
import { Check, Trash } from '@phosphor-icons/react';
import { focusColors } from './focusColors';

const SUCCESS_TRANSITION_DURATION = 3400;

export default function GoalSettingsDialog({ goals, onSave, onClose, onSaved }) {
  const [draft, setDraft] = React.useState(() => goals.map((item) => ({ ...item })));
  const [saved, setSaved] = React.useState(false);

  const update = (index, field, value) => {
    setDraft((items) => items.map((item, itemIndex) => (
      itemIndex === index ? { ...item, [field]: value } : item
    )));
  };

  return (
    <>
      {saved ? (
        <div className="new-focus-success focus-settings-success" role="status" aria-live="polite">
          <span><Check size={30} weight="bold" aria-hidden="true" /></span>
          <strong>atividade editada</strong>
        </div>
      ) : (
        <>
          <div className="focus-settings-header">
            <div>
              <h2>ajustar atividades</h2>
              <p>edite suas atividades personalizadas.</p>
            </div>
          </div>
          {draft.length === 0 ? (
            <p className="focus-settings-empty">crie uma atividade personalizada para editar aqui.</p>
          ) : (
            <div className="focus-settings-list">
              {draft.map((item, index) => (
                <div className="focus-settings-item" key={`${item.id}-${index}`}>
                  <div className="focus-settings-fields goal-settings-fields">
                    <label className="goal-settings-name-field">
                      nome
                      <input
                        className="nexo-welcome-neobrutalist-input"
                        value={item.name === 'Fundação' ? 'fundação' : item.name}
                        aria-label="Nome do objetivo"
                        onChange={(event) => update(index, 'name', event.target.value)}
                      />
                    </label>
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
                      <div className="focus-settings-actions">
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`Excluir a atividade "${item.name}"?`)) {
                              setDraft((items) => items.filter((_, itemIndex) => itemIndex !== index));
                            }
                          }}
                          aria-label="Excluir objetivo"
                        >
                          <Trash size={15} />
                        </button>
                      </div>
                    </div>
                  </div>
                  {index < draft.length - 1 && <span className="focus-settings-divider" aria-hidden="true" />}
                </div>
              ))}
            </div>
          )}
          <button
            className="primary start focus-settings-save"
            onClick={() => {
              onSave(draft);
              setSaved(true);
              onSaved?.();
              window.setTimeout(onClose, SUCCESS_TRANSITION_DURATION);
            }}
          >
            salvar ajustes
          </button>
        </>
      )}
    </>
  );
}
