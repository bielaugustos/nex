import React from 'react';
import {
  CONTRACT_PREFERENCES, LEVEL_PREFERENCES, MODALITY_PREFERENCES,
  normalizeJobPreferences,
} from '../lib/jobPreferences.js';

export default function JobPreferences({ value, onChange }) {
  const [expanded, setExpanded] = React.useState(true);
  const [draft, setDraft] = React.useState(() => normalizeJobPreferences(value));

  React.useEffect(() => {
    setDraft(normalizeJobPreferences(value));
  }, [value]);

  const field = (key, next) => setDraft((current) => ({ ...current, [key]: next }));
  const select = (key, label, options) => (
    <label className="nexo-preferences-field" key={key}>
      {label}
      <select value={draft[key]} onChange={(event) => field(key, event.target.value)}>
        {options.map((option) => <option key={option} value={option}>{option}</option>)}
      </select>
    </label>
  );

  return (
    <section className="nexo-preferences" aria-label="Preferências de oportunidades">
      <div className="nexo-preferences-heading">
        <div>
          <strong>Minhas preferências</strong>
          <p>
            Personalize a ordem das sugestões.<br />
            Tudo fica neste dispositivo.
          </p>
        </div>
        <button
          type="button"
          className="nexo-preferences-toggle"
          aria-expanded={expanded}
          onClick={() => setExpanded((current) => !current)}
        >
          {expanded ? 'Recolher' : 'Expandir'}
        </button>
      </div>
      {expanded && (
        <form onSubmit={(event) => {
          event.preventDefault();
          onChange(normalizeJobPreferences(draft));
        }}
        >
          <div className="nexo-preferences-grid">
            {select('modality', 'Modalidade', MODALITY_PREFERENCES)}
            {select('contract', 'Contrato', CONTRACT_PREFERENCES)}
            {select('level', 'Nível', LEVEL_PREFERENCES)}
            <label className="nexo-preferences-field">
              Cidade ou região
              <input
                value={draft.location}
                maxLength={100}
                onChange={(event) => field('location', event.target.value)}
                placeholder="Opcional"
              />
            </label>
            <label className="nexo-preferences-field">
              Remuneração mínima (R$)
              <input
                type="number"
                min="1"
                max="99999999"
                value={draft.minimumSalary}
                onChange={(event) => field('minimumSalary', event.target.value)}
                placeholder="Opcional"
              />
            </label>
          </div>
          <div className="nexo-preferences-actions">
            <button type="submit">Salvar preferências</button>
          </div>
        </form>
      )}
    </section>
  );
}
