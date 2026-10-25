import React from 'react';
import {
  TRACK_STAGES_34_99,
  trackingId34_99,
  beginTracking34_99,
  advanceTracking34_99,
  removeTracking34_99,
} from '../lib/communityTracking34_99.mjs';

export default function CommunityTracking34_99({ job, tracking, onChange }) {
  const id = trackingId34_99(job);
  const entry = id ? tracking?.[id] : null;
  const [note, setNote] = React.useState('');

  if (!id) return null;

  const index = entry ? TRACK_STAGES_34_99.indexOf(entry.stage) : -1;
  const nextStage = TRACK_STAGES_34_99[index + 1];

  return (
    <section className="nexo-application-tracker" aria-label="Meu acompanhamento privado">
      {!entry ? (
        <button
          type="button"
          className="nexo-application-advance"
          onClick={() => onChange((current) => beginTracking34_99(current, job))}
        >
          Tenho interesse
        </button>
      ) : (
        <>
          <h4>Meu acompanhamento · {entry.stage}</h4>
          <p className="hint">Pessoal e offline. Não modifica o anúncio público.</p>
          {entry.stage !== 'Encerrada' && (
            <>
              <label>
                Observação opcional
                <textarea
                  rows={2}
                  maxLength={500}
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  placeholder="Anotação particular sobre esta etapa"
                />
              </label>
              <button
                type="button"
                className="nexo-application-advance"
                onClick={() => {
                  onChange((current) => advanceTracking34_99(current, id, note));
                  setNote('');
                }}
              >
                Avançar etapa → {nextStage}
              </button>
            </>
          )}
          {entry.stage === 'Encerrada' && (
            <>
              <p className="hint">Acompanhamento encerrado. A vaga pública permanece independente.</p>
              <button
                type="button"
                className="nexo-jobs-delete"
                onClick={() => {
                  if (!window.confirm('Excluir este acompanhamento individual? A vaga pública da comunidade não será alterada.')) return;
                  onChange((current) => removeTracking34_99(current, id));
                }}
              >
                Excluir acompanhamento
              </button>
            </>
          )}
        </>
      )}
    </section>
  );
}
