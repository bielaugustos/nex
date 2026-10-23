import React from 'react';
import { ArrowDown, ArrowUp, Check, Trash } from '@phosphor-icons/react';
import { focusIconOptions } from './focusIcons';
import { focusColors } from './focusColors';

export default function FocusSettingsDialog({ modes, onSave, onClose }) {
  const [draft, setDraft] = React.useState(() => modes.map((item) => ({ ...item })));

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
      <h2>Ajustar focos</h2>
      {draft.length === 0 ? (
        <p className="focus-settings-empty">Crie um foco personalizado para editá-lo aqui.</p>
      ) : (
        <div className="focus-settings-list">
          {draft.map((item, index) => (
            <div className="focus-settings-item" key={`${item.name}-${index}`}>
              <div className="focus-settings-fields">
                <input
                  value={item.name}
                  aria-label="Nome do foco"
                  onChange={(event) => update(index, 'name', event.target.value)}
                />
                <input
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
