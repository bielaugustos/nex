import React from 'react';
import { CaretLineDown, Square } from '@phosphor-icons/react';
import FocusSettingsItem from './FocusSettingsItem.jsx';
import FocusTextLoop from './FocusTextLoop.jsx';

export default function FocusSettingsDialog({
  modes, onSave, onClose, newFocusPresentation, onNewFocusPresentationChange,
}) {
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
      <div className="focus-settings-header">
        <div>
          <h2>ajustar focos</h2>
          <p>escolha como os diálogos aparecem em todo o app.</p>
        </div>
        <div className="focus-presentation-settings" aria-label="Modo de exibição global do app">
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
            <span className="focus-presentation-more" aria-hidden="true">...</span>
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
              onClose();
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
              onClose();
            }}
          >
            salvar ajustes
          </button>
          <div className="focus-settings-list has-text-loop">
            {draft.map((item, index) => (
              <React.Fragment key={item.id ?? `focus-${index}`}>
                <FocusSettingsItem
                  item={item}
                  index={index}
                  update={update}
                  move={move}
                  remove={() => setDraft((items) => items.filter((_, itemIndex) => itemIndex !== index))}
                />
                {index < draft.length - 1 && (
                  <FocusTextLoop className="focus-settings-text-loop" />
                )}
              </React.Fragment>
            ))}
          </div>
        </>
      )}
    </>
  );
}
