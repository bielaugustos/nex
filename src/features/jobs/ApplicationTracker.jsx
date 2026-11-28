import React from 'react';
import { ArrowRight, CheckCircle, NotePencil } from '@phosphor-icons/react';
import {
  addApplicationNote, changeStage, nextStage, normalizeEvents, stageOf, STAGES,
} from '../../lib/applicationTracking.js';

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
  const [isAdvancing, setIsAdvancing] = React.useState(false);
  const events = normalizeEvents(job);
  const isInitialStage = stage === 'Disponível';
  const isClosedStage = stage === 'Encerrada';
  const isClosingInterview = stage === 'Entrevista' && stageOf(job) === 'Entrevista';
  const isObservationAction = !isInitialStage && !isClosedStage && !isClosingInterview && stage === stageOf(job);

  React.useEffect(() => {
    setStage(stageOf(job));
  }, [job]);

  React.useEffect(() => {
    if (!isAdvancing) return undefined;
    const timeout = setTimeout(() => setIsAdvancing(false), 450);
    return () => clearTimeout(timeout);
  }, [isAdvancing]);

  const submit = (event) => {
    event.preventDefault();
    try {
      const current = stageOf(job);
      const target = stage !== current ? stage : nextStage(current);
      const updated = target
        ? changeStage(job, target, details)
        : addApplicationNote(job, details);
      setStage(stageOf(updated));
      setIsAdvancing(Boolean(target && target !== current));
      onChange(updated);
      setDetails('');
      setError('');
    } catch (cause) {
      setError(cause.message);
    }
  };

  return (
    <section className="nexo-application-tracker" aria-label="acompanhamento da candidatura">
      <h4>acompanhamento</h4>
      <form className="nexo-application-form" onSubmit={submit}>
        <div className={[
          isClosedStage ? 'nexo-application-stage-row is-closed' : '',
          isAdvancing ? 'is-advancing' : '',
        ].filter(Boolean).join(' ') || undefined}>
          <label className="nexo-application-stage">
            Etapa
            <select value={stage} onChange={(event) => setStage(event.target.value)}>
              {STAGES.map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>
          {isClosedStage && (
            <button
              type="button"
              className="nexo-application-completed"
              aria-label="candidatura conquistada"
              title="candidatura conquistada"
              disabled
            >
              <CheckCircle size={22} weight="fill" aria-hidden="true" />
            </button>
          )}
        </div>
        {!isInitialStage && !isClosedStage && (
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
                ? 'ex.: currículo enviado'
                : stage === 'Candidatura preparada'
                  ? 'ex.: esperando resposta da empresa.'
                  : stage === 'Candidatura enviada'
                    ? 'agendamento de entrevista - hh:mm - dd/mm'
                    : stage === 'Entrevista'
                      ? 'entrevista realizada, descreva os detalhes ou encerre o acompanhamento.'
                      : 'ex.: enviei o currículo pelo portal da empresa'}
            />
          </label>
        )}
        {error && <p className="nexo-job-error" role="alert">{error}</p>}
        {!isClosedStage && (
          <button
            type="submit"
            className={isInitialStage || isObservationAction || isClosingInterview
              ? `${isInitialStage
                ? 'nexo-application-advance'
                : isObservationAction
                  ? 'nexo-application-observation'
                  : 'nexo-application-close'} nexo-welcome-start-button nexo-welcome-neobrutalist-button`
              : ''}
          >
            {isInitialStage ? (
              <>
                Avançar etapa
                <span className="nexo-welcome-neobrutalist-icon nexo-welcome-neobrutalist-icon-small">
                  <ArrowRight size={11} aria-hidden="true" />
                </span>
              </>
            ) : isClosingInterview ? 'encerrar acompanhamento' : stage !== stageOf(job) ? 'salvar acompanhamento' : (
              <>
                Registrar observação
                <span className="nexo-welcome-neobrutalist-icon nexo-welcome-neobrutalist-icon-small">
                  <NotePencil size={11} aria-hidden="true" />
                </span>
              </>
            )}
          </button>
        )}
      </form>
      <div className="nexo-application-history">
        <strong>histórico</strong>
        {events.length === 0 ? (
          <p>nenhuma movimentação registrada.</p>
        ) : (
          <ol>
            {events.map((event) => (
              <li key={event.id}>
                {event.kind === 'note'
                  ? `observação em ${event.stage}`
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
