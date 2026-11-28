import React from 'react';
import { Heart } from '@phosphor-icons/react';
import {
  TRACK_STAGES_34_99,
  trackingId34_99,
  beginTracking34_99,
  advanceTracking34_99,
  removeTracking34_99,
} from '../../lib/communityTracking34_99.mjs';

export default function CommunityTracking34_99({ job, tracking, onChange }) {
  const id = trackingId34_99(job);
  const entry = id ? tracking?.[id] : null;
  const [note, setNote] = React.useState('');

  if (!id) return null;

  const index = entry ? TRACK_STAGES_34_99.indexOf(entry.stage) : -1;
  const nextStage = TRACK_STAGES_34_99[index + 1];
  const history = Array.isArray(entry?.history)
    ? entry.history
    : [];

  const formatDate = (timestamp) => {
    const date = new Date(timestamp);
    return Number.isNaN(date.getTime())
      ? ''
      : date.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
  };

  return (
    <section className="nexo-application-tracker" aria-label="meu acompanhamento privado">
      {!entry ? (
        <button
          type="button"
          className="nexo-application-advance nexo-application-interest"
          onClick={() => onChange((current) => beginTracking34_99(current, job))}
        >
          Tenho interesse
          <Heart weight="fill" aria-hidden="true" />
        </button>
      ) : (
        <>
          <h4>Meu acompanhamento · {entry.stage}</h4>
          <p className="hint">pessoal e offline. não modifica o anúncio público.</p>
          <div className="nexo-application-history">
            <strong>histórico de acompanhamento</strong>
            {history.length === 0 ? (
              <p>nenhuma movimentação registrada.</p>
            ) : (
              <ol>
                {history.map((event) => (
                  <li key={event.id}>
                    {event.kind === 'started'
                      ? 'interesse registrado'
                      : `${event.previous} → ${event.stage}`}
                    <time dateTime={new Date(event.at).toISOString()}>
                      {formatDate(event.at)}
                    </time>
                    {event.details && <p>{event.details}</p>}
                  </li>
                ))}
              </ol>
            )}
          </div>
          {entry.stage !== 'Encerrada' && (
            <>
              <label>
                Observação opcional
                <textarea
                  rows={2}
                  maxLength={500}
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  placeholder="anotação particular sobre esta etapa"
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
              <p className="hint">acompanhamento encerrado. A vaga pública permanece independente.</p>
              <button
                type="button"
                className="nexo-jobs-delete"
                onClick={() => {
                  if (!window.confirm('excluir este acompanhamento individual? a vaga pública da comunidade não será alterada.')) return;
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
