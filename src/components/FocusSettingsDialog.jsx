import React from 'react';
import { ArrowDown, ArrowUp, Check, Square, Trash } from '@phosphor-icons/react';
import { focusIconOptions } from './focusIcons';
import { focusColors } from './focusColors';

export default function FocusSettingsDialog({
  modes, onSave, onClose, newFocusPresentation, onNewFocusPresentationChange,
}) {
  const [draft, setDraft] = React.useState(() => modes.map((item) => ({ ...item })));
  const [saved, setSaved] = React.useState(false);

  const update = (index, field, value) => {
    setDraft((items) => items.map((item, itemIndex) => (
      itemIndex === index ? { ...item, [field]: value } : item
    )));
  };

  const move = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= draft.length) return;
    setDraft((items) => {
      const next = [...items];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  return (
    <>
      {saved ? (
        <div className="new-focus-success focus-settings-success" role="status" aria-live="polite">
          <span><Check size={30} weight="bold" aria-hidden="true" /></span>
          <strong>Foco editado</strong>
        </div>
      ) : (
        <>
          <h2>Ajustar focos</h2>
          <fieldset className="focus-presentation-settings">
            <legend>Novo foco</legend>
            <p>Escolha como o formulário de criação aparece.</p>
            <div>
              <button
              type="button"
              className={newFocusPresentation === 'modal' ? 'selected' : ''}
              aria-pressed={newFocusPresentation === 'modal'}
              aria-label="Caixa central"
              title="Caixa central"
              onClick={() => onNewFocusPresentationChange('modal')}
              >
              <Square size={18} weight="bold" aria-hidden="true" />
              <span>Caixa central</span>
              </button>
              <button
              type="button"
              className={newFocusPresentation === 'drawer' ? 'selected' : ''}
              aria-pressed={newFocusPresentation === 'drawer'}
              aria-label="Drawer"
              title="Drawer"
              onClick={() => onNewFocusPresentationChange('drawer')}
              >
              <ArrowDown size={18} weight="bold" aria-hidden="true" />
              <span>Drawer</span>
              </button>
            </div>
          </fieldset>
          {draft.length === 0 ? (
            <p className="focus-settings-empty">Crie um foco personalizado para editá-lo aqui.</p>
          ) : (
            <div className="focus-settings-list">
              {draft.map((item, index) => (
              <div className="focus-settings-item" key={item.id ?? `focus-${index}`}>
                <div className="focus-settings-fields">
                  <input
                    className="nexo-welcome-neobrutalist-input"
                    value={item.name}
                    aria-label="Nome do foco"
                    onChange={(event) => update(index, 'name', event.target.value)}
                  />
                  <input
                    className="nexo-welcome-neobrutalist-input"
                    type="number"
                    min="1"
                    max="180"
                    value={Math.round(item.duration / 60)}
                    aria-label="Duração em minutos"
                    onChange={(event) => update(index, 'duration', Number(event.target.value) * 60)}
                  />
                  <div className="focus-settings-colors" aria-label="Cor do foco">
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
                  <div className="focus-settings-icon-options">
                    {focusIconOptions.map(({ name, label, Icon }) => (
                      <button
                        type="button"
                        key={name}
                        className={item.icon === name ? 'selected' : ''}
                        aria-label={`Ícone ${label}`}
                        title={label}
                        onClick={() => update(index, 'icon', name)}
                      >
                        <Icon size={15} />
                      </button>
                    ))}
                  </div>
                </div>
                <div className="focus-settings-actions">
                  <button type="button" onClick={() => move(index, -1)} aria-label="Mover para cima">
                    <ArrowUp size={15} />
                  </button>
                  <button type="button" onClick={() => move(index, 1)} aria-label="Mover para baixo">
                    <ArrowDown size={15} />
                  </button>
                  <button type="button" onClick={() => setDraft((items) => items.filter((_, itemIndex) => itemIndex !== index))} aria-label="Excluir foco">
                    <Trash size={15} />
                  </button>
                </div>
              </div>
              ))}
            </div>
          )}
          <button
            className="primary focus-settings-save nexo-welcome-start-button nexo-welcome-neobrutalist-button"
            onClick={() => {
              onSave(draft);
              setSaved(true);
              window.setTimeout(onClose, 1100);
            }}
          >
            Salvar ajustes
            <span className="nexo-welcome-neobrutalist-icon nexo-welcome-neobrutalist-icon-small">
              <Check size={11} aria-hidden="true" />
            </span>
          </button>
        </>
      )}
    </>
  );
}
