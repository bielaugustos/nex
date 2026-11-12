import React from 'react';
import { Lightbulb, SpeakerHigh, X } from '@phosphor-icons/react';
import {
  LANGUAGES, applyAnswer, buildSessionRecord, checkTyped, claimAchievements, comboMultiplier, dayKey, dueCards,
  finishSession, gradeCard, hintsLeft, isNewCard, levelOf, levelTitle, nextComboStep, normalizeCard, normalizeScore,
  pickOptions, spendHint,
} from '../models/flashcard.js';

const MODES = [
  ['classico', 'clássico', 'vire o cartão e se autoavalie · ×1'],
  ['multipla', 'múltipla escolha', '4 opções, bom para começar · ×0,8'],
  ['digitar', 'digitar', 'escreva a resposta, o app confere · ×1,5'],
  ['ouvir', 'ouvir', 'ouça e escreva o que entendeu · ×1,5'],
];

const fmt = (value) => String(value).replace('.', ',');

const speak = (text, language) => {
  if (!globalThis.speechSynthesis || !globalThis.SpeechSynthesisUtterance) return false;
  const utterance = new globalThis.SpeechSynthesisUtterance(text);
  utterance.lang = LANGUAGES[language]?.voice || 'en-US';
  globalThis.speechSynthesis.cancel();
  globalThis.speechSynthesis.speak(utterance);
  return true;
};

function CountUp({ value }) {
  const [shown, setShown] = React.useState(0);
  React.useEffect(() => {
    const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    if (reduced || value <= 0) { setShown(value); return undefined; }
    const start = performance.now();
    let frame;
    const tick = (now) => {
      const progress = Math.min(1, (now - start) / 800);
      setShown(Math.round(value * progress));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return <>{`+${shown}`}</>;
}

export default function FlashcardSession({
  deck, cards, decks = [], setCards, score, setScore, setSessions, onExit, onRestart, onReviewed,
}) {
  const [mode, setMode] = React.useState(null);
  const [queue] = React.useState(() => dueCards(cards, { deckId: deck?.id ?? null, newPerDay: score.newPerDay }).map((card) => card.id));
  const [order, setOrder] = React.useState(queue);
  const [index, setIndex] = React.useState(0);
  const [flipped, setFlipped] = React.useState(false);
  const [typed, setTyped] = React.useState('');
  const [result, setResult] = React.useState(null);
  const [usedHint, setUsedHint] = React.useState(false);
  const [summary, setSummary] = React.useState(null);
  const [reviewing, setReviewing] = React.useState(false);
  const [lastGain, setLastGain] = React.useState(0);
  const [combo, setCombo] = React.useState(0);
  const [pulse, setPulse] = React.useState(0);

  const cardsRef = React.useRef(cards);
  const scoreRef = React.useRef(normalizeScore(score));
  const shownAt = React.useRef(Date.now());
  const savedSummary = React.useRef(null);
  const run = React.useRef({
    gained: 0, correct: 0, wrong: 0, combo: 0, maxCombo: 0, startedAt: Date.now(), missed: new Set(), requeued: new Set(),
    startLevel: levelOf(score.points),
    learnedBefore: new Set(cards.filter((card) => normalizeCard(card).box >= 4 && card.firstSeenAt).map((card) => card.id)),
  });

  const deckCards = cards.filter((card) => !deck || card.deckId === deck.id);
  const currentId = order[index];
  const current = cardsRef.current.find((card) => card.id === currentId);
  const options = React.useMemo(
    () => (current && mode === 'multipla' ? pickOptions(current, deckCards) : []),
    [currentId, mode],
  );

  React.useEffect(() => {
    shownAt.current = Date.now();
    if (mode === 'ouvir' && current && !result) speak(current.front, current.language);
  }, [currentId, mode, reviewing]);

  const answered = run.current.correct + run.current.wrong;

  const finish = () => {
    const data = run.current;
    const answeredNow = data.correct + data.wrong;
    const done = finishSession(scoreRef.current, { cards: cardsRef.current, answered: answeredNow });
    const claimed = claimAchievements(done.score, {
      cards: cardsRef.current, decks, session: { answered: answeredNow, wrong: data.wrong },
    });
    scoreRef.current = claimed.score;
    setScore(claimed.score);
    const total = data.gained + done.gained + claimed.gained;
    if (answeredNow > 0) {
      onReviewed?.(deck?.id);
      setSessions((previous) => [
        ...(Array.isArray(previous) ? previous : []),
        buildSessionRecord({
          deckId: deck?.id, correct: data.correct, wrong: data.wrong, points: total, startedAt: data.startedAt,
        }),
      ].slice(-200));
    }
    const leveledUp = levelOf(claimed.score.points) > data.startLevel;
    if (leveledUp) globalThis.navigator?.vibrate?.(200);
    const learned = cardsRef.current.filter((card) => normalizeCard(card).box >= 4 && card.firstSeenAt && !data.learnedBefore.has(card.id)).length;
    const remaining = dueCards(cardsRef.current, { deckId: deck?.id ?? null, newPerDay: claimed.score.newPerDay }).length;
    const next = {
      points: total,
      correct: data.correct,
      wrong: data.wrong,
      learned,
      leveledUp,
      goalReached: done.goalReached,
      streakBonus: done.streakBonus,
      newly: claimed.newly,
      maxCombo: data.maxCombo,
      minutes: Math.max(1, Math.round((Date.now() - data.startedAt) / 60000)),
      accuracy: answeredNow ? Math.round((data.correct / answeredNow) * 100) : 0,
      missed: [...data.missed],
      remaining,
      finalPoints: claimed.score.points,
    };
    savedSummary.current = next;
    setSummary(next);
  };

  const exit = () => {
    if (!summary && !reviewing && answered > 0) finish();
    else onExit();
  };

  const resetCardState = () => {
    setFlipped(false);
    setTyped('');
    setResult(null);
    setUsedHint(false);
  };

  const startReview = () => {
    setReviewing(true);
    setOrder(summary.missed);
    setIndex(0);
    setSummary(null);
    resetCardState();
  };

  const useHint = () => {
    if (!usedHint) {
      scoreRef.current = spendHint(scoreRef.current);
      setScore(scoreRef.current);
    }
    setUsedHint(true);
  };

  const grade = (value) => {
    if (!current) return;
    const data = run.current;
    let nextOrder = order;
    if (!reviewing) {
      const today = dayKey();
      const outcome = applyAnswer(scoreRef.current, value, {
        mode,
        combo: data.combo,
        firstTry: !data.missed.has(current.id),
        usedHint,
        isNew: isNewCard(current),
        box: normalizeCard(current).box,
        responseMs: Date.now() - shownAt.current,
        answersToday: (current.reviewHistory || []).filter((item) => dayKey(new Date(item.at)) === today).length,
      });
      scoreRef.current = outcome.score;
      setScore(outcome.score);
      data.gained += outcome.gained;
      data.combo = outcome.combo;
      data.maxCombo = Math.max(data.maxCombo, outcome.combo);
      setCombo(outcome.combo);
      if (value === 'acertei') setPulse((count) => count + 1);
      setLastGain(outcome.gained);
      if (value === 'errei') {
        data.wrong += 1;
        data.missed.add(current.id);
      } else {
        data.correct += 1;
      }
      cardsRef.current = cardsRef.current.map((card) => (card.id === current.id ? gradeCard(card, value) : card));
      setCards(cardsRef.current);
      if (value === 'errei' && !data.requeued.has(current.id)) {
        data.requeued.add(current.id);
        nextOrder = [...order, current.id];
        setOrder(nextOrder);
      }
    }
    resetCardState();
    if (index + 1 >= nextOrder.length) {
      if (reviewing) {
        setReviewing(false);
        setSummary({ ...savedSummary.current, missed: [] });
      } else finish();
    } else setIndex(index + 1);
  };

  const check = (answer) => {
    if (result || !current) return;
    setResult({ correct: checkTyped(answer, current), answer });
    setFlipped(true);
  };

  if (summary) {
    const level = levelOf(summary.finalPoints);
    const toNext = 100 - (summary.finalPoints % 100);
    return (
      <section className="fc-session" aria-label="Resumo da sessão">
        {summary.leveledUp && <p className="fc-levelup" role="status">{`nível ${level}!`}</p>}
        <div className="fc-confetti" aria-hidden="true">
          {Array.from({ length: 14 }, (_, i) => (
            <i key={i} style={{ left: `${(i * 7 + 4) % 100}%`, background: ['#ff7015', '#facc15', '#3b82f6', '#22c55e', '#ec4899'][i % 5], animationDelay: `${(i % 5) * 120}ms` }} />
          ))}
        </div>
        <h2>sessão completa!</h2>
        <p className="fc-bigscore" aria-label={`${summary.points} pontos`}><CountUp value={summary.points} /> pts</p>
        <dl className="fc-summary">
          <div><dt>acertos</dt><dd>{`${summary.correct} / ${summary.correct + summary.wrong} · ${summary.accuracy}%`}</dd></div>
          <div><dt>maior combo</dt><dd>{`×${fmt(comboMultiplier(summary.maxCombo))} (${summary.maxCombo})`}</dd></div>
          <div><dt>dominados</dt><dd>{`${summary.learned} novas palavras`}</dd></div>
          <div><dt>tempo</dt><dd>{`${summary.minutes} min`}</dd></div>
        </dl>
        <div className="fc-progress" aria-hidden="true"><span style={{ width: `${summary.finalPoints % 100}%` }} /></div>
        <p className="fc-hint">{`nível ${level} · ${levelTitle(level)} · faltam ${toNext} pts p/ nível ${level + 1}`}</p>
        {summary.goalReached && <p className="fc-hint">meta diária batida! +50</p>}
        {summary.streakBonus > 0 && <p className="fc-hint">{`bônus de sequência diária +${summary.streakBonus}`}</p>}
        {summary.newly.map((item) => <p key={item.id} className="fc-hint" role="status">{`🏆 ${item.label} +${item.reward}`}</p>)}
        {summary.missed.length > 0 && (
          <button type="button" className="fc-secondary" onClick={startReview}>{`revisar erros (${summary.missed.length})`}</button>
        )}
        <div className="fc-filters">
          {summary.remaining > 0 && <button type="button" className="fc-secondary" onClick={onRestart}>continuar</button>}
          <button type="button" className="fc-primary" onClick={onExit}>concluir</button>
        </div>
      </section>
    );
  }

  if (!mode) {
    return (
      <section className="fc-session" aria-label="Escolher modo de estudo">
        <header className="fc-head">
          <button type="button" className="fc-icon" aria-label="Sair" onClick={onExit}><X size={18} /></button>
          <h2>{deck?.name || 'revisão do dia'}</h2>
        </header>
        {queue.length === 0 ? <p className="fc-hint">Nada para revisar agora. Volte amanhã ou adicione cartões.</p> : (
          <>
            <p className="fc-hint">{`${queue.length} cartões para estudar`}</p>
            <div className="fc-modes">
              {MODES.map(([value, label, help]) => (
                <button key={value} type="button" onClick={() => setMode(value)}>
                  <strong>{label}</strong>
                  <small>{help}</small>
                </button>
              ))}
            </div>
          </>
        )}
      </section>
    );
  }

  if (!current) return null;
  const classic = mode === 'classico';
  const showBack = flipped || Boolean(result);
  const multiplier = comboMultiplier(combo);
  const step = nextComboStep(combo);
  const left = hintsLeft(score);
  const hintLabel = usedHint
    ? `${String(current.back).charAt(0)}…${current.example ? ` · ${current.example}` : ''}`
    : `dica (${left})`;

  return (
    <section className="fc-session" aria-label="Sessão de estudo">
      <header className="fc-head">
        <button type="button" className="fc-icon" aria-label="Sair" onClick={exit}><X size={18} /></button>
        <h2>{reviewing ? 'revisar erros' : deck?.name || 'revisão do dia'}</h2>
        <span className="fc-hint">{`${Math.min(index + 1, order.length)}/${order.length}`}</span>
      </header>
      <div className="fc-progress" aria-hidden="true"><span style={{ width: `${(index / order.length) * 100}%` }} /></div>
      {reviewing ? <p className="fc-hint">sem pontos nesta revisão</p> : (
        <div className="fc-status">
          <span key={pulse} className={pulse ? 'fc-combo is-pulse' : 'fc-combo'}>{`🔥 ${combo} combo ×${fmt(multiplier)}`}</span>
          <span>{`💡 ${left}${score.shields > 0 ? ` · 🛡 ${score.shields}` : ''}`}</span>
          {lastGain > 0 && <span className="fc-gain" aria-live="polite">{`+${lastGain} pts`}</span>}
        </div>
      )}
      {!reviewing && step && <p className="fc-hint">{`faltam ${step - combo} p/ ×${fmt(comboMultiplier(step))}`}</p>}

      <button
        type="button"
        className={`fc-card ${showBack ? 'is-flipped' : ''}`}
        onClick={() => classic && setFlipped((value) => !value)}
        aria-label={classic ? (flipped ? 'Mostrar frente' : 'Virar cartão') : 'Cartão'}
      >
        {mode === 'ouvir' && !showBack ? (
          <span className="fc-listen">
            <SpeakerHigh size={36} aria-hidden="true" />
            <small>toque no botão abaixo para ouvir de novo</small>
          </span>
        ) : <strong>{showBack ? current.back : current.front}</strong>}
        {showBack && current.example && <em>{current.example}</em>}
        {classic && !flipped && <small>toque para virar</small>}
      </button>

      {mode === 'ouvir' && (
        <button type="button" className="fc-secondary" onClick={() => speak(current.front, current.language) || null}>
          <SpeakerHigh size={16} aria-hidden="true" /> ouvir de novo
        </button>
      )}

      {!showBack && !result && (
        <button type="button" className="fc-secondary" disabled={!usedHint && left === 0} onClick={useHint} aria-pressed={usedHint}>
          <Lightbulb size={16} aria-hidden="true" /> {hintLabel}
        </button>
      )}

      {(mode === 'digitar' || mode === 'ouvir') && !result && (
        <form className="fc-type" onSubmit={(event) => { event.preventDefault(); check(typed); }}>
          <input aria-label="Sua resposta" value={typed} onChange={(event) => setTyped(event.target.value)} autoFocus autoComplete="off" />
          <button type="submit" className="fc-primary">conferir</button>
        </form>
      )}

      {mode === 'multipla' && !result && (
        <div className="fc-options" role="group" aria-label="Opções">
          {options.map((option) => (
            <button key={option} type="button" onClick={() => check(option)}>{option}</button>
          ))}
        </div>
      )}

      {result && (
        <>
          <p className={`fc-result ${result.correct ? 'is-ok' : 'is-bad'}`} role="status">
            {result.correct ? 'resposta correta!' : `correto: ${current.back}`}
          </p>
          <button type="button" className="fc-primary" onClick={() => grade(result.correct ? 'acertei' : 'errei')}>próximo</button>
        </>
      )}

      {classic && flipped && (
        <div className="fc-answers" role="group" aria-label="Como foi?">
          <button type="button" className="is-bad" onClick={() => grade('errei')}>✕ errei</button>
          <button type="button" className="is-mid" onClick={() => grade('dificil')}>~ difícil</button>
          <button type="button" className="is-ok" onClick={() => grade('acertei')}>✓ acertei</button>
        </div>
      )}
    </section>
  );
}
