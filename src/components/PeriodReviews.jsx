import ExpandableTextarea from './ExpandableTextarea.jsx';
import React from 'react';
import { FloppyDisk, PencilSimple, Trash, X } from '@phosphor-icons/react';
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
  const [periodTypeOpen, setPeriodTypeOpen] = React.useState(false);
  const [draft, setDraft] = React.useState(blank);
  const [error, setError] = React.useState('');
  const sectionRef = React.useRef(null);
  const periodTypeRef = React.useRef(null);
  const period = reviewPeriod(type, offset);
  const metrics = reviewMetrics(sessions, plans, period);
  const reviewList = Array.isArray(reviews) ? reviews : [];
  const existing = reviewList.find((item) => item.key === period.key);

  React.useEffect(() => {
    setDraft(Object.fromEntries(fields.map(([key]) => [key, existing?.[key] || ''])));
    setError('');
  }, [period.key, existing?.updatedAt]);

  React.useEffect(() => {
    const closePeriodType = (event) => {
      if (!periodTypeRef.current?.contains(event.target)) setPeriodTypeOpen(false);
    };
    document.addEventListener('pointerdown', closePeriodType);
    return () => document.removeEventListener('pointerdown', closePeriodType);
  }, []);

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
    setPeriodTypeOpen(false);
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
          <div className="period-reviews-head-controls">
            <div ref={periodTypeRef} className={`period-reviews-period nexo-welcome-select${periodTypeOpen ? ' is-open' : ''}`}>
              <span className="sr-only">Tipo de revisão</span>
              <button
                type="button"
                className="nexo-welcome-select-trigger"
                aria-haspopup="listbox"
                aria-expanded={periodTypeOpen}
                aria-label="Tipo de revisão"
                onClick={() => setPeriodTypeOpen((open) => !open)}
              >
                {type === 'week' ? 'Semanal' : 'Mensal'}
              </button>
              <div
                className={`nexo-welcome-select-menu${periodTypeOpen ? ' is-visible' : ''}`}
                role="listbox"
                aria-label="Tipo de revisão"
                aria-hidden={!periodTypeOpen}
              >
                {[
                  ['week', 'Semanal'],
                  ['month', 'Mensal'],
                ].map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    role="option"
                    aria-selected={type === value}
                    className={type === value ? 'is-selected' : ''}
                    onClick={() => changeType(value)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            {!expanded && (
              <div className={`period-reviews-actions${existing ? ' period-reviews-existing-actions' : ''}`}>
                <button
                  type="button"
                  className={existing
                    ? 'primary nexo-welcome-neobrutalist-button period-reviews-edit'
                    : 'primary nexo-welcome-neobrutalist-button period-reviews-write'}
                  aria-label={existing ? 'Editar revisão' : 'Escrever revisão'}
                  title={existing ? 'Editar revisão' : 'Escrever revisão'}
                  onClick={() => {
                    setExpanded(true);
                    scrollToReview();
                  }}
                >
                  <PencilSimple size={17} weight="bold" aria-hidden="true" />
                </button>
                {existing && (
                  <button
                    type="button"
                    className="secondary nexo-welcome-neobrutalist-button period-reviews-cancel period-reviews-delete"
                    aria-label="Excluir revisão"
                    title="Excluir revisão"
                    onClick={remove}
                  >
                    <Trash size={17} weight="bold" aria-hidden="true" />
                  </button>
                )}
              </div>
            )}
          </div>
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
      {expanded && (
        <form className="period-reviews-form" onSubmit={save}>
          {fields.map(([key, label, placeholder]) => (
            <label key={key}>
              {label}
              <ExpandableTextarea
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
            <button
              type="submit"
              className="primary nexo-welcome-neobrutalist-button period-reviews-save-icon"
              aria-label="Salvar revisão"
              title="Salvar revisão"
            >
              <FloppyDisk size={17} weight="bold" aria-hidden="true" />
            </button>
            <button
              type="button"
              className="secondary nexo-welcome-neobrutalist-button period-reviews-cancel period-reviews-cancel-icon"
              aria-label="Cancelar"
              title="Cancelar"
              onClick={() => {
                setExpanded(false);
                scrollToReview();
              }}
            >
              <X size={17} weight="bold" aria-hidden="true" />
            </button>
          </div>
        </form>
      )}
      <p className="period-reviews-footnote">As reflexões são salvas no dispositivo. Os indicadores são recalculados com os dados atuais.</p>
    </section>
  );
}
