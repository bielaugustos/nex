import ExpandableTextarea from '../../components/ExpandableTextarea.jsx';
import React from 'react';
import { FloppyDisk, Star } from '@phosphor-icons/react';
import { useStored } from '../../hooks/useStored';
import { sessionMinutes } from '../../lib/analytics.js';
import '../../styles/feedback360.css';

const dimensions = [
  ['focus', 'qualidade do foco', 'quanto você conseguiu permanecer presente nas sessões?'],
  ['progress', 'progresso percebido', 'o quanto seus registros mostram avanço em relação aos seus objetivos?'],
  ['energy', 'energia e ritmo', 'como você avalia o equilíbrio entre esforço, pausas e energia?'],
  ['consistency', 'consistência', 'quão sustentável foi manter sua rotina de foco?'],
];

const blank = {
  focus: '',
  progress: '',
  energy: '',
  consistency: '',
  highlights: '',
  nextStep: '',
};

function averageRating(sessions) {
  const ratings = sessions
    .map((session) => Number(session.rating))
    .filter((rating) => Number.isInteger(rating) && rating >= 1 && rating <= 5);
  return ratings.length
    ? (ratings.reduce((total, rating) => total + rating, 0) / ratings.length).toFixed(1)
    : '—';
}

export default function Feedback360({ sessions = [] }) {
  const [saved, setSaved] = useStored('feedback-360', null);
  const [draft, setDraft] = React.useState(() => ({ ...blank, ...(saved?.answers || {}) }));
  const [message, setMessage] = React.useState('');
  const recentSessions = React.useMemo(
    () => [...sessions]
      .filter((session) => session?.phase !== 'break' && session?.category !== 'Descanso')
      .sort((first, second) => Number(second.timestamp) - Number(first.timestamp))
      .slice(0, 5),
    [sessions],
  );
  const totalMinutes = Math.round(sessions.reduce((total, session) => total + sessionMinutes(session), 0));

  const updateAnswer = (key, value) => {
    setDraft((current) => ({ ...current, [key]: value }));
    setMessage('');
  };

  const save = (event) => {
    event.preventDefault();
    const missingDimension = dimensions.find(([key]) => !draft[key]);
    if (missingDimension) {
      setMessage(`responda: ${missingDimension[1].toLowerCase()}.`);
      return;
    }
    setSaved({ answers: draft, submittedAt: Date.now() });
    setMessage('avaliação salva neste dispositivo.');
  };

  return (
    <section className="feedback360" aria-labelledby="feedback360-title">
      <header className="feedback360-heading">
        <div>

          <h3 id="feedback360-title">olhe para seus registros por outros ângulos.</h3>
          <p>use as sessões e suas avaliações para perceber o que está funcionando e escolher o próximo ajuste.</p>
        </div>
        <div className="feedback360-score" aria-label={`Média das avaliações: ${averageRating(sessions)}`}>
          <Star size={15} weight="fill" aria-hidden="true" />
          <strong>{averageRating(sessions)}</strong>
          <small>média das sessões</small>
        </div>
      </header>

      <div className="feedback360-context" aria-label="Resumo dos registros">
        <div><strong>{sessions.length}</strong><span>sessões</span></div>
        <div><strong>{totalMinutes}m</strong><span>de foco</span></div>
        <div><strong>{recentSessions.filter((session) => session.rating != null).length}</strong><span>avaliadas recentemente</span></div>
      </div>

      {recentSessions.length > 0 && (
        <div className="feedback360-sessions">
          <span className="feedback360-section-label">últimos registros</span>
          <ul>
            {recentSessions.map((session) => (
              <li key={session.id}>
                <span>{session.title || session.category || 'sessão de foco'}</span>
                <small>{Math.round(sessionMinutes(session))} min · {session.rating ? `${session.rating}/5` : 'sem avaliação'}</small>
              </li>
            ))}
          </ul>
        </div>
      )}

      <form className="feedback360-form" onSubmit={save}>
        <div className="feedback360-dimensions">
          {dimensions.map(([key, label, description]) => (
            <fieldset key={key}>
              <legend>{label}</legend>
              <p>{description}</p>
              <div className="feedback360-rating" role="radiogroup" aria-label={label}>
                {[1, 2, 3, 4, 5].map((value) => (
                  <label key={value}>
                    <input
                      type="radio"
                      name={`feedback-${key}`}
                      value={value}
                      checked={draft[key] === String(value)}
                      onChange={() => updateAnswer(key, String(value))}
                    />
                    <span>{value}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
        </div>

        <label className="feedback360-text-field">
          <span>o que seus registros revelam sobre você?</span>
          <ExpandableTextarea
            rows={4}
            maxLength={2000}
            value={draft.highlights}
            onChange={(event) => updateAnswer('highlights', event.target.value)}
            placeholder="um padrão, conquista ou dificuldade que você percebeu..."
          />
        </label>
        <label className="feedback360-text-field">
          <span>qual será seu próximo ajuste?</span>
          <ExpandableTextarea
            rows={3}
            maxLength={1000}
            value={draft.nextStep}
            onChange={(event) => updateAnswer('nextStep', event.target.value)}
            placeholder="uma mudança pequena e possível para as próximas sessões..."
          />
        </label>

        <div className="feedback360-footer">
          {message && <p className="feedback360-message" role="status">{message}</p>}
          <button type="submit" className="primary start focus-settings-save">
            <FloppyDisk size={16} weight="bold" aria-hidden="true" />
            {saved ? 'atualizar avaliação' : 'salvar avaliação'}
          </button>
        </div>
      </form>
      <p className="feedback360-note">sua avaliação fica salva localmente e pode ser atualizada a qualquer momento.</p>
    </section>
  );
}
