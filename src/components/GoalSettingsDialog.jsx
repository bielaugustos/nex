import React from 'react';
import { Trash } from '@phosphor-icons/react';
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
      <div className="focus-settings-header">
        <div>
          <h2>ajustar atividades</h2>
          <p>edite suas atividades personalizadas.</p>
        </div>
      </div>
      <button
        className="primary start focus-settings-save"
        onClick={() => {
          onSave(draft);
          onClose();
        }}
      >
        salvar ajustes
      </button>
      {draft.length === 0 ? (
        <div className="focus-settings-empty-state">
          <div className="focus-settings-empty-content">
            <strong>nenhuma atividade personalizada</strong>
            <p className="focus-settings-empty">crie uma atividade para editar seus ajustes aqui.</p>
          </div>
        </div>
      ) : (
        <div className="focus-settings-list focus-settings-separated-list">
          {draft.map((item, index) => (
            <React.Fragment key={`${item.id}-${index}`}>
              <div className="focus-settings-item">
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
                    {index > 0 && (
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
                    )}
                  </div>
                </div>
              </div>
              {index < draft.length - 1 && (
                <span className="focus-settings-divider" aria-hidden="true" />
              )}
            </React.Fragment>
          ))}
        </div>
      )}
    </>
  );
}
