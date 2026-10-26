import React from 'react';
import { useStored } from '../hooks/useStored';

const REACTIONS = [
  { key: 'like', emoji: '👍', label: 'Vi esta vaga', angle: -72 },
  { key: 'clap', emoji: '👏', label: 'Apoiar', angle: -43 },
  { key: 'love', emoji: '❤️', label: 'Amar', angle: -15 },
  { key: 'insight', emoji: '💡', label: 'Insight', angle: 15 },
  { key: 'curious', emoji: '🤔', label: 'Curioso', angle: 43 },
  { key: 'fire', emoji: '🔥', label: 'Incrível', angle: 72 },
];

const EMPTY_COUNTS = Object.fromEntries(REACTIONS.map(({ key }) => [key, 0]));

function normalizeReaction(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return { mine: null, counts: { ...EMPTY_COUNTS } };
  }
  const counts = { ...EMPTY_COUNTS };
  REACTIONS.forEach(({ key }) => {
    const count = Number(value.counts?.[key]);
    counts[key] = Number.isInteger(count) && count > 0 ? count : 0;
  });
  return {
    mine: REACTIONS.some(({ key }) => key === value.mine) ? value.mine : null,
    counts,
  };
}

export default function JobReactions({ job, consent = false, onView, disabled = false }) {
  const postId = job?.publicPostId || job?.id;
  const [stored, setStored] = useStored('job-reactions', {});
  const [open, setOpen] = React.useState(false);
  const timerRef = React.useRef(null);
  const longPressRef = React.useRef(false);

  if (!postId) return null;

  const reaction = normalizeReaction(stored?.[postId]);
  const selected = consent ? REACTIONS.find(({ key }) => key === reaction.mine) : null;
  const total = Object.values(reaction.counts).reduce((sum, count) => sum + count, 0);

  async function choose(key) {
    if (!consent || disabled) return;
    const previous = normalizeReaction(stored?.[postId]);
    const nextMine = previous.mine === key ? null : key;
    if (nextMine && typeof onView === 'function' && !(await onView(key))) return;
    setStored((current) => {
      const previous = normalizeReaction(current?.[postId]);
      const nextMine = previous.mine === key ? null : key;
      const counts = { ...previous.counts };
      if (previous.mine) counts[previous.mine] = Math.max(0, counts[previous.mine] - 1);
      if (nextMine) counts[nextMine] += 1;
      return { ...(current || {}), [postId]: { mine: nextMine, counts } };
    });
    setOpen(false);
  }

  function clearPress() {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = null;
  }

  function startPress(event) {
    if (!consent || (event.pointerType === 'mouse' && event.button !== 0)) return;
    longPressRef.current = false;
    clearPress();
    timerRef.current = window.setTimeout(() => {
      longPressRef.current = true;
      setOpen(true);
    }, 420);
  }

  function finishPress() {
    clearPress();
    if (!consent || disabled) return;
    if (!longPressRef.current) void choose('like');
    longPressRef.current = false;
  }

  function cancelPress() {
    clearPress();
    longPressRef.current = false;
  }

  return (
    <div className={`nexo-job-reactions${open ? ' is-open' : ''}`} aria-label="Reações da oportunidade">
      {open && (
        <button
          type="button"
          className="nexo-job-reaction-backdrop"
          aria-label="Fechar reações"
          onClick={() => setOpen(false)}
        />
      )}
      <div className="nexo-job-reactions-bar">
        <div className={`nexo-job-reaction-orbit${open ? ' is-open' : ''}`}>
          {REACTIONS.map(({ key, emoji, label, angle }) => (
            <button
              type="button"
              key={key}
              className={`nexo-job-reaction-option${reaction.mine === key ? ' is-selected' : ''}`}
              style={{ '--reaction-angle': `${angle}deg`, '--reaction-counter-angle': `${-angle}deg` }}
              aria-label={label}
              aria-pressed={reaction.mine === key}
              disabled={disabled}
              onClick={() => void choose(key)}
            >
              {emoji}
            </button>
          ))}
          <button
            type="button"
            className={`nexo-job-reaction-trigger${selected ? ' is-reacted' : ''}`}
            aria-expanded={open}
            aria-label={consent ? 'Reagir (toque ou pressione longamente)' : 'Consinta para reagir'}
            disabled={!consent || disabled}
            onPointerDown={startPress}
            onPointerUp={finishPress}
            onPointerLeave={cancelPress}
            onPointerCancel={cancelPress}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                void choose('like');
              }
            }}
          >
            <span aria-hidden="true">{selected?.emoji || '👍'}</span>
            <span>{selected?.label || 'Vi esta vaga'}</span>
          </button>
        </div>
        <span className="nexo-job-reactions-note">Toque ou segure</span>
      </div>
      {consent && total > 0 && (
        <div className="nexo-job-reaction-summary" aria-label={`${total} reação(ões)`}>
          {REACTIONS.filter(({ key }) => reaction.counts[key] > 0).map(({ key, emoji }) => (
            <span className="nexo-job-reaction-chip" key={key}>
              <span aria-hidden="true">{emoji}</span>
              <b>{reaction.counts[key]}</b>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
