import React from 'react';
import { CaretLeft } from '@phosphor-icons/react';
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
        <button type="button" className="links-icon-btn" aria-label="Voltar" onClick={onBack}>
          <CaretLeft size={18} aria-hidden="true" />
        </button>
        <h2>configurações de links</h2>
      </header>

      <div className="links-sheet">
        <label>
          ordenar por
          <select value={settings.sort} onChange={(event) => onSettings({ sort: event.target.value })}>
            {SORTS.map((value) => <option key={value} value={value}>{SORT_LABELS[value]}</option>)}
          </select>
        </label>
        <label className="links-radio">
          <input type="checkbox" checked={settings.clipboard} onChange={(event) => onSettings({ clipboard: event.target.checked })} />
          detectar link copiado ao focar o campo
        </label>
        <label className="links-radio">
          <input type="checkbox" checked={settings.focusLock} onChange={(event) => onSettings({ focusLock: event.target.checked })} />
          durante o foco, só abrir links da coleção da atividade
        </label>
        <label className="links-radio">
          <input type="checkbox" checked={settings.showArchived} onChange={(event) => onSettings({ showArchived: event.target.checked })} />
          mostrar coleções arquivadas
        </label>
      </div>

      <div className="links-section-head"><h2>backup</h2></div>
      <div className="links-triage-actions">
        <button
          type="button"
          onClick={() => download('nexo-links.json', JSON.stringify({ links: links.filter((l) => !l.deletedAt), collections }, null, 2), 'application/json')}
        >
          exportar JSON
        </button>
        <button type="button" onClick={() => download('nexo-links.csv', linksToCsv(links, collections), 'text/csv')}>
          exportar CSV
        </button>
      </div>

      <div className="links-section-head">
        <h2>{`lixeira (${trash.length}) · 30 dias`}</h2>
        {trash.length > 0 && <button type="button" className="links-text-btn" onClick={onEmptyTrash}>esvaziar</button>}
      </div>
      {trash.length === 0 ? <p className="links-empty">Lixeira vazia.</p> : (
        <ul className="links-list">
          {trash.map((link) => (
            <li key={link.id} className="links-row">
              <div className="links-row-main">
                <strong>{link.title}</strong>
                <span>{`${link.domain} · excluído ${relativeTime(link.deletedAt)}`}</span>
              </div>
              <button type="button" className="links-text-btn" onClick={() => onRestore(link.id)}>restaurar</button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
