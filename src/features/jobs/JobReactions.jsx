import React from 'react';
import { useStored } from '../../hooks/useStored';

const REACTIONS = [
  { key: 'like', label: 'Vi esta vaga', angle: -72 },
  { key: 'clap', label: 'Apoiar', angle: -43 },
  { key: 'love', label: 'Amar', angle: -15 },
];

const EMPTY_COUNTS = Object.fromEntries(REACTIONS.map(({ key }) => [key, 0]));

function doodleUrl(cacheBust) {
  return `https://doodleipsum.com/40?shape=circle&bg=transparent&n=${encodeURIComponent(cacheBust)}`;
}

function ReactionArtwork({ src }) {
  return (
    <span className="nexo-job-reaction-art" aria-hidden="true">
      <img src={src} alt="" onError={(event) => { event.currentTarget.hidden = true; }} />
    </span>
  );
}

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
  const artwork = React.useMemo(
    () => Object.fromEntries(
      REACTIONS.map(({ key }, index) => [key, doodleUrl(`${postId}-${index}-${Math.random()}`)]),
    ),
    [postId],
  );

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
          {REACTIONS.map((reactionOption) => (
            <button
              type="button"
              key={reactionOption.key}
              className={`nexo-job-reaction-option${reaction.mine === reactionOption.key ? ' is-selected' : ''}`}
              style={{ '--reaction-angle': `${reactionOption.angle}deg`, '--reaction-counter-angle': `${-reactionOption.angle}deg` }}
              aria-label={reactionOption.label}
              aria-pressed={reaction.mine === reactionOption.key}
              disabled={disabled}
              onClick={() => void choose(reactionOption.key)}
            >
              <ReactionArtwork src={artwork[reactionOption.key]} />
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
            <ReactionArtwork
              src={artwork[selected?.key || 'like']}
            />
            <span>{selected?.label || 'Vi esta vaga'}</span>
          </button>
        </div>
        <span className="nexo-job-reactions-note">Toque ou segure</span>
      </div>
      {consent && total > 0 && (
        <div className="nexo-job-reaction-summary" aria-label={`${total} reação(ões)`}>
          {REACTIONS.filter(({ key }) => reaction.counts[key] > 0).map((reactionOption) => (
            <span className="nexo-job-reaction-chip" key={reactionOption.key}>
              <ReactionArtwork src={artwork[reactionOption.key]} />
              <b>{reaction.counts[reactionOption.key]}</b>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
