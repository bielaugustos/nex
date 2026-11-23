import React from 'react';
import {
  CONTRACT_PREFERENCES, LEVEL_PREFERENCES, MODALITY_PREFERENCES,
  normalizeJobPreferences,
} from '../../lib/jobPreferences.js';

export default function JobPreferences({ value, onChange }) {
  const [editing, setEditing] = React.useState(false);
  const headingRef = React.useRef(null);
  const wasEditing = React.useRef(false);
  React.useEffect(() => {
    if (wasEditing.current && !editing) headingRef.current?.focus();
    wasEditing.current = editing;
  }, [editing]);
  const [draft, setDraft] = React.useState(() => normalizeJobPreferences(value));

  React.useEffect(() => {
    if (!editing) setDraft(normalizeJobPreferences(value));
  }, [value, editing]);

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
        <div><strong ref={headingRef} tabIndex={-1}>Minhas preferências</strong><p>Personalize a ordem das sugestões. Tudo fica neste dispositivo.</p></div>
        {!editing && (
          <button
            type="button"
            className="nexo-jobs-edit-button"
            onClick={() => setEditing(true)}
          >
            Editar preferências
          </button>
        )}
      </div>
      {editing ? (
        <form aria-label="Editar preferências de oportunidades" onSubmit={(event) => {
          event.preventDefault();
          onChange(normalizeJobPreferences(draft));
          setEditing(false);
        }}>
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
                inputMode="numeric"
                min="1"
                max="99999999"
                value={draft.minimumSalary}
                onChange={(event) => field('minimumSalary', event.target.value)}
                placeholder="Opcional"
              />
            </label>
            <label className="nexo-preferences-interest-optin">
              <input
                type="checkbox"
                checked={draft.useSavedInterests}
                onChange={(event) => field('useSavedInterests', event.target.checked)}
              />
              Considerar padrões das vagas que salvei nas sugestões (opcional)
            </label>
          </div>
          <div className="nexo-preferences-actions">
            <button type="submit" className="nexo-jobs-edit-button">Salvar preferências</button>
          </div>
        </form>
      ) : (
        <p className="nexo-preferences-summary">{[
          draft.modality, draft.contract, draft.level, draft.location,
          draft.minimumSalary ? `A partir de R$ ${Number(draft.minimumSalary).toLocaleString('pt-BR')}` : '',
          draft.useSavedInterests ? 'Interesses salvos ativados' : '',
        ].filter((item) => item && item !== 'Indiferente').join(' · ') || 'Nenhuma preferência definida.'}</p>
      )}
    </section>
  );
}
