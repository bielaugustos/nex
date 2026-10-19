import React from 'react';
import { ArrowRight } from '@phosphor-icons/react';
import {
  addApplicationNote, changeStage, nextStage, normalizeEvents, stageOf, STAGES,
} from '../lib/applicationTracking.js';

const formatDate = (timestamp) => new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
}).format(new Date(timestamp));

export default function ApplicationTracker({ job, onChange }) {
  const [stage, setStage] = React.useState(stageOf(job));
  const [details, setDetails] = React.useState('');
  const [error, setError] = React.useState('');
  const events = normalizeEvents(job);
  const isInitialStage = stage === 'Disponível';

  React.useEffect(() => {
    setStage(stageOf(job));
  }, [job]);

  const submit = (event) => {
    event.preventDefault();
    try {
      const current = stageOf(job);
      const target = stage !== current ? stage : nextStage(current);
      const updated = target
        ? changeStage(job, target, details)
        : addApplicationNote(job, details);
      setStage(stageOf(updated));
      onChange(updated);
      setDetails('');
      setError('');
    } catch (cause) {
      setError(cause.message);
    }
  };

  return (
    <section className="nexo-application-tracker" aria-label="Acompanhamento da candidatura">
      <h4>Acompanhamento</h4>
      <form className="nexo-application-form" onSubmit={submit}>
        <label className="nexo-application-stage">
          Etapa
          <select value={stage} onChange={(event) => setStage(event.target.value)}>
            {STAGES.map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>
        {!isInitialStage && (
          <label>
            Observação (opcional)
            <textarea
              rows={2}
              maxLength={500}
              value={details}
              onChange={(event) => {
                setDetails(event.target.value);
                setError('');
              }}
              placeholder={stage === 'Interesse'
                ? 'Ex.: Currículo enviado'
                : stage === 'Candidatura preparada'
                  ? 'Ex: Esperando resposta da empresa.'
                  : stage === 'Candidatura enviada'
                    ? 'Agendamento de entrevista - HH:MM - DD/MM'
                    : stage === 'Entrevista'
                      ? 'Entrevista realizada, descreva os detalhes ou encerre o acompanhamento.'
                      : 'Ex.: enviei o currículo pelo portal da empresa'}
            />
          </label>
        )}
        {error && <p className="nexo-job-error" role="alert">{error}</p>}
        <button type="submit" className={isInitialStage ? 'nexo-application-advance' : ''}>
          {isInitialStage ? (
            <>
              Avançar etapa
              <ArrowRight size={16} aria-hidden="true" />
            </>
          ) : stage !== stageOf(job) ? 'Salvar acompanhamento' : 'Registrar observação'}
        </button>
      </form>
      <div className="nexo-application-history">
        <strong>Histórico</strong>
        {events.length === 0 ? (
          <p>Nenhuma movimentação registrada.</p>
        ) : (
          <ol>
            {events.map((event) => (
              <li key={event.id}>
                {event.kind === 'note'
                  ? `Observação em ${event.stage}`
                  : `${event.previous} → ${event.stage}`}
                <time dateTime={new Date(event.at).toISOString()}>{formatDate(event.at)}</time>
                {event.details && <p>{event.details}</p>}
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}
