import React from 'react';
import { ArrowCounterClockwise, Trash } from '@phosphor-icons/react';
import { SORTS, linksToCsv, relativeTime } from '../models/link.js';

const SORT_LABELS = { recentes: 'recentes', nome: 'nome', abertos: 'mais abertos' };

const download = (name, content, type) => {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  URL.revokeObjectURL(url);
};

export default function LinksSettings({
  settings, onSettings, links, collections, trash, onRestore, onEmptyTrash, onBack,
}) {
  return (
    <section className="links-page" aria-label="Configurações de links">
      <header className="links-head">
        <h2>configurações de links</h2>
      </header>

      <div className="links-sheet">
        <label>
          ordenar por
          <span className="links-settings-select-control">
            <select value={settings.sort} onChange={(event) => onSettings({ sort: event.target.value })}>
              {SORTS.map((value) => <option key={value} value={value}>{SORT_LABELS[value]}</option>)}
            </select>
          </span>
        </label>
        <label className="links-radio">
          <input className={`links-task-checkbox${settings.clipboard ? ' is-completed' : ''}`} type="checkbox" checked={settings.clipboard} onChange={(event) => onSettings({ clipboard: event.target.checked })} />
          detectar link copiado ao focar o campo
        </label>
        <label className="links-radio">
          <input className={`links-task-checkbox${settings.focusLock ? ' is-completed' : ''}`} type="checkbox" checked={settings.focusLock} onChange={(event) => onSettings({ focusLock: event.target.checked })} />
          durante o foco, só abrir links da coleção da atividade
        </label>
        <label className="links-radio">
          <input className={`links-task-checkbox${settings.showArchived ? ' is-completed' : ''}`} type="checkbox" checked={settings.showArchived} onChange={(event) => onSettings({ showArchived: event.target.checked })} />
          mostrar coleções arquivadas
        </label>
      </div>

      <div className="links-section-head"><h2>backup</h2></div>
      <div className="links-triage-actions">
        <button
          type="button"
          aria-label="Exportar JSON"
          title="Exportar JSON"
          onClick={() => download('nexo-links.json', JSON.stringify({ links: links.filter((l) => !l.deletedAt), collections }, null, 2), 'application/json')}
        >
          <Trash size={16} aria-hidden="true" />
        </button>
        <button type="button" onClick={() => download('nexo-links.csv', linksToCsv(links, collections), 'text/csv')}>
          exportar CSV
        </button>
      </div>

      <div className="links-section-head">
        <h2>{`lixeira (${trash.length}) · 30 dias`}</h2>
        {trash.length > 0 && <button type="button" className="links-text-btn links-no-reminder-button links-empty-trash-button" onClick={onEmptyTrash}>esvaziar</button>}
      </div>
      {trash.length === 0 ? <p className="links-empty">lixeira vazia.</p> : (
        <ul className="links-list">
          {trash.map((link) => (
            <li key={link.id} className="links-row">
              <div className="links-row-main">
                <strong>{link.title}</strong>
                <span>{`${link.domain} · excluído ${relativeTime(link.deletedAt)}`}</span>
              </div>
              <button type="button" className="links-text-btn links-action-btn links-restore-button" aria-label="Restaurar link" title="Restaurar link" onClick={() => onRestore(link.id)}>
                <ArrowCounterClockwise size={16} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
