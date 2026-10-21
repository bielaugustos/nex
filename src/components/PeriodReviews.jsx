import React from 'react';
import { useStored } from '../hooks/useStored';
import { reviewMetrics, reviewPeriod, saveReview } from '../lib/periodReviews.js';
import '../styles/periodReviews.css';

const fields = [
  ['worked', 'O que funcionou bem?', 'Conquistas e acertos do período'],
  ['challenges', 'Quais foram as dificuldades?', 'O que atrapalhou seu planejamento?'],
  ['learned', 'O que aprendi?', 'Uma observação ou descoberta importante'],
  ['nextPriorities', 'Prioridades para o próximo período', 'O que merece atenção a seguir?'],
];
const blank = { worked: '', challenges: '', learned: '', nextPriorities: '' };

export default function PeriodReviews({ sessions }) {
  const [reviews, setReviews] = useStored('period-reviews', []);
  const [plans] = useStored('plan-items', []);
  const [type, setType] = React.useState('week');
  const [offset, setOffset] = React.useState(0);
  const [expanded, setExpanded] = React.useState(false);
  const [draft, setDraft] = React.useState(blank);
  const [error, setError] = React.useState('');
  const sectionRef = React.useRef(null);
  const period = reviewPeriod(type, offset);
  const metrics = reviewMetrics(sessions, plans, period);
  const reviewList = Array.isArray(reviews) ? reviews : [];
  const existing = reviewList.find((item) => item.key === period.key);

  React.useEffect(() => {
    setDraft(Object.fromEntries(fields.map(([key]) => [key, existing?.[key] || ''])));
    setError('');
  }, [period.key, existing?.updatedAt]);

  const scrollToReview = () => {
    requestAnimationFrame(() => {
      sectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const save = (event) => {
    event.preventDefault();
    try {
      const nextReviews = saveReview(reviewList, period, draft);
      setReviews(nextReviews);
      setError('');
      setExpanded(false);
      scrollToReview();
    } catch (cause) {
      setError(cause.message);
    }
  };

  const remove = () => {
    if (!window.confirm('Excluir esta revisão? As sessões e atividades serão preservadas.')) return;
    setReviews(reviewList.filter((item) => item.key !== period.key));
    setExpanded(false);
    scrollToReview();
  };

  const changeType = (value) => {
    setType(value);
    setOffset(0);
    setExpanded(false);
    scrollToReview();
  };

  const changeOffset = (nextOffset) => {
    setOffset(nextOffset);
    setExpanded(false);
    scrollToReview();
  };

  return (
    <section ref={sectionRef} className="period-reviews" aria-label="Revisões periódicas">
      <div className="period-reviews-head">
        <div>
          <h3>REVISÕES</h3>
          <p>Aprendizados e prioridades com base nos registros reais.</p>
        </div>
        <label className="period-reviews-period">
          <span className="sr-only">Tipo de revisão</span>
          <select aria-label="Tipo de revisão" value={type} onChange={(event) => changeType(event.target.value)}>
            <option value="week">Semanal</option>
            <option value="month">Mensal</option>
          </select>
        </label>
      </div>
      <div className="period-reviews-nav">
        <button
          type="button"
          className="secondary"
          aria-label="Período anterior"
          onClick={() => {
            changeOffset(Math.max(-240, offset - 1));
          }}
        >
          ‹
        </button>
        <strong>{period.label}</strong>
        <button
          type="button"
          className="secondary"
          aria-label="Próximo período"
          disabled={offset === 0}
          onClick={() => {
            changeOffset(Math.min(0, offset + 1));
          }}
        >
          ›
        </button>
      </div>
      <div className="period-reviews-stats">
        <div><small>Foco realizado</small><strong>{Math.floor(metrics.seconds / 3600)}h {Math.floor((metrics.seconds % 3600) / 60)}m</strong></div>
        <div><small>Sessões</small><strong>{metrics.sessions}</strong></div>
        <div><small>Dias ativos</small><strong>{metrics.activeDays}</strong></div>
        <div><small>Atividades concluídas*</small><strong>{metrics.completedTasks}/{metrics.plannedTasks}</strong></div>
      </div>
      <p className="period-reviews-footnote">
        *Situação atual das atividades planejadas para o período, não um registro histórico de quando foram concluídas.
      </p>
      {existing && !expanded && (
        <div className="period-reviews-saved">
          {fields.filter(([key]) => existing[key]).map(([key, label]) => (
            <div key={key}><strong>{label}</strong><p>{existing[key]}</p></div>
          ))}
        </div>
      )}
      {expanded ? (
        <form className="period-reviews-form" onSubmit={save}>
          {fields.map(([key, label, placeholder]) => (
            <label key={key}>
              {label}
              <textarea
                rows={3}
                maxLength={4000}
                value={draft[key]}
                onChange={(event) => setDraft((previous) => ({ ...previous, [key]: event.target.value }))}
                placeholder={placeholder}
              />
            </label>
          ))}
          {error && <p role="alert">{error}</p>}
          <div className="period-reviews-actions">
            <button type="submit" className="primary">Salvar revisão</button>
            <button type="button" className="secondary" onClick={() => {
              setExpanded(false);
              scrollToReview();
            }}>Cancelar</button>
          </div>
        </form>
      ) : (
        <div className="period-reviews-actions">
          <button type="button" className="secondary" onClick={() => {
            setExpanded(true);
            scrollToReview();
          }}>
            {existing ? 'Editar revisão' : 'Escrever revisão'}
          </button>
          {existing && <button type="button" className="secondary" onClick={remove}>Excluir revisão</button>}
        </div>
      )}
      <p className="period-reviews-footnote">As reflexões são salvas no dispositivo. Os indicadores são recalculados com os dados atuais.</p>
    </section>
  );
}
