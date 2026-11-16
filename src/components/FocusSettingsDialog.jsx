import React from 'react';
import { CaretLineDown, Check, Square } from '@phosphor-icons/react';
import FocusSettingsItem from './FocusSettingsItem.jsx';

const SUCCESS_TRANSITION_DURATION = 3400;

export default function FocusSettingsDialog({
  modes, onSave, onClose, onSaved, newFocusPresentation, onNewFocusPresentationChange,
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
          <strong>foco editado</strong>
        </div>
      ) : (
        <>
          <div className="focus-settings-header">
            <div>
              <h2>ajustar focos</h2>
              <p>escolha como a exibição aparece.</p>
            </div>
            <div className="focus-presentation-settings" aria-label="Modo de exibição do novo foco">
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
              <span>caixa central</span>
              </button>
              <button
              type="button"
              className={newFocusPresentation === 'drawer' ? 'selected' : ''}
              aria-pressed={newFocusPresentation === 'drawer'}
              aria-label="Drawer"
              title="Drawer"
              onClick={() => onNewFocusPresentationChange('drawer')}
              >
              <span className="focus-presentation-icon-box">
                <CaretLineDown size={14} weight="bold" aria-hidden="true" />
              </span>
              <span>drawer</span>
              </button>
            </div>
            </div>
          </div>
          {draft.length === 0 ? (
            <div className="focus-settings-empty-state">
              <p className="focus-settings-empty">crie um foco personalizado para editá-lo aqui.</p>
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
            </div>
          ) : (
            <>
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
              <div className="focus-settings-list">
                {draft.map((item, index) => (
                  <FocusSettingsItem
                    key={item.id ?? `focus-${index}`}
                    item={item}
                    index={index}
                    showDivider={index < draft.length - 1}
                    update={update}
                    move={move}
                    remove={() => setDraft((items) => items.filter((_, itemIndex) => itemIndex !== index))}
                  />
                ))}
              </div>
            </>
          )}
        </>
      )}
    </>
  );
}
