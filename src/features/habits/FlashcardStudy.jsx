import React from 'react';
import {
  ArrowClockwise, ArrowCounterClockwise, Barbell, BookOpen, Brain, Briefcase, Code, Coffee, Compass, Folder, Gear,
  GraduationCap, GridFour, Lightbulb, ListBullets, PencilSimple, Play, Plus, SketchLogo, Star, Target, Trash, Translate,
} from '@phosphor-icons/react';
import FlashcardRow from './FlashcardRow.jsx';
import FlashcardSession from './FlashcardSession.jsx';
import Modal from '../../components/Modal.jsx';
import { useStored } from '../../hooks/useStored';
import { translateText } from '../../lib/translate.js';
import { COLLECTION_COLORS } from '../../models/link.js';
import {
  DAILY_GOALS, DEFAULT_SCORE, dailyReviews, LANGUAGES, achievements, claimAchievements, createCard, createDeck, deckStats, dueCards,
  filterCards, freezeAvailable, hintsLeft, initialScore, levelOf, levelTitle, masterCard, normalizeScore, parseTags,
  newCardsPerDayForDeck, normalizeAnswer, normalizeCard, todayReviewCount, weekDays, weeklyAccuracy,
} from '../../models/flashcard.js';
import { setCompleted } from '../../models/plan.js';
import { focusColors } from '../../components/focusColors';
import { focusIconOptions } from '../../components/focusIcons';
import '../../styles/flashcardStudy.css';

const ICONS = {
  folder: Folder, briefcase: Briefcase, graduation: GraduationCap, book: BookOpen, code: Code, star: Star,
  target: Target, brain: Brain, coffee: Coffee, compass: Compass, barbell: Barbell, bulb: Lightbulb, sketch: SketchLogo,
};
const RING_R = 68;
const RING_C = 2 * Math.PI * RING_R;
const RING_ARC = RING_C * 0.75;
const RING_GAP = RING_C - RING_ARC;
const RING_ROTATE = 'rotate(135 85 85)';
const FILTERS = [['todos', 'todos'], ['vencidos', 'vencidos'], ['dificeis', 'difíceis']];
const ITEM_HELP = {
  dicas: 'Você tem 3 dicas por dia, renovadas à meia-noite. Ao usar, o app mostra a 1ª letra e o exemplo, e a resposta vale 5 pontos.',
  escudos: 'Um escudo perdoa 1 erro e mantém seu combo. Você ganha 1 a cada 7 dias seguidos de estudo.',
  congelar: 'Protege sua sequência diária se você perder 1 dia. É concedido automaticamente 1 vez por semana.',
};
const emptyDraft = (deckId) => ({
  deckId, front: '', back: '', example: '', tags: '', batch: false, batchText: '', translateLater: false,
});

export default function FlashcardStudy({
  cards, setCards, decks = [], setDecks, disabled = false, studyRequest = null,
  deckBackRequest = null, onDeckViewChange, newFocusPresentation = 'modal',
}) {
  const [storedScore, setStoredScore] = useStored('flashcard-score', null);
  const [, setSessions] = useStored('flashcard-sessions', []);
  const [, setPlanItems] = useStored('plan-items', []);
  const [layout, setLayout] = React.useState('grade');
  const [view, setView] = React.useState('home');
  const [studyDeck, setStudyDeck] = React.useState(null);
  const [filter, setFilter] = React.useState('todos');
  const [menu, setMenu] = React.useState(false);
  const [renaming, setRenaming] = React.useState(null);
  const [settings, setSettings] = React.useState(false);
  const [newDeck, setNewDeck] = React.useState(null);
  const [draft, setDraft] = React.useState(null);
  const [keepOpen, setKeepOpen] = React.useState(true);
  const [selected, setSelected] = React.useState(null);
  const [message, setMessage] = React.useState('');
  const [translating, setTranslating] = React.useState(false);
  const [nonce, setNonce] = React.useState(0);
  const [detail, setDetail] = React.useState(null);
  const [range, setRange] = React.useState(7);
  const [resetting, setResetting] = React.useState(null);
  const [scrollToFlashcards, setScrollToFlashcards] = React.useState(false);

  const score = normalizeScore(storedScore);
  const setScore = (next) => setStoredScore(typeof next === 'function' ? next(score) : next);
  const setDailyGoalFromStepper = (dailyGoal) => setScore({ ...score, dailyGoal, newPerDay: dailyGoal });
  const safeCards = Array.isArray(cards) ? cards : [];
  const today = new Date().toLocaleDateString('sv-SE');
  const deck = decks.find((item) => item.id === view);
  const selecting = selected !== null;

  React.useEffect(() => {
    if (deckBackRequest?.nonce) exitToFlashcards();
  }, [deckBackRequest?.nonce]);

  React.useEffect(() => {
    onDeckViewChange?.(Boolean(deck || view === 'study' || view === 'placar'));
    return () => onDeckViewChange?.(false);
  }, [deck, view, onDeckViewChange]);

  React.useEffect(() => {
    if (storedScore === null && safeCards.length >= 0) setStoredScore(initialScore(safeCards));
  }, []);

  React.useEffect(() => {
    if (storedScore === null) return;
    const claimed = claimAchievements(storedScore, { cards: safeCards, decks });
    if (claimed.newly.length) {
      setStoredScore(claimed.score);
      say(`🏆 ${claimed.newly.map((item) => `${item.label} +${item.reward}`).join(' · ')}`);
    }
  }, [safeCards.length, decks, storedScore === null]);

  React.useEffect(() => {
    if (view !== 'home' && view !== 'study' && view !== 'placar' && !decks.some((item) => item.id === view)) setView('home');
  }, [view, decks]);

  React.useEffect(() => {
    if (view !== 'home' || !scrollToFlashcards) return;
    let frame;
    let nextFrame;
    frame = globalThis.requestAnimationFrame?.(() => {
      nextFrame = globalThis.requestAnimationFrame?.(() => {
        const target = document.getElementById('flashcards-module');
        if (!target) return;
        const top = target.getBoundingClientRect().top + (globalThis.scrollY || 0) - 16;
        globalThis.scrollTo?.({ top, behavior: 'smooth' });
        setScrollToFlashcards(false);
      });
    });
    return () => {
      if (frame) globalThis.cancelAnimationFrame?.(frame);
      if (nextFrame) globalThis.cancelAnimationFrame?.(nextFrame);
    };
  }, [view, scrollToFlashcards]);

  const stats = React.useMemo(() => ({
    reviewedToday: todayReviewCount(safeCards, today),
    accuracy: weeklyAccuracy(safeCards),
    due: dueCards(safeCards, { today, newPerDay: score.newPerDay }).length,
  }), [safeCards, score.newPerDay, today]);
  const trophies = achievements(score);
  const week = weekDays(safeCards, today);
  const level = levelOf(score.points);
  const say = (text) => setMessage(text);
  const levelProgress = Math.min(1, (score.points - ((level - 1) * 100)) / 100);
  const ringFill = RING_ARC * levelProgress;
  const ringEmpty = RING_C - ringFill;
  const weekStrip = React.useMemo(() => {
    const days = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
    const todayDate = new Date();
    const dow = todayDate.getDay();
    return Array.from({ length: 7 }, (_, i) => {
      const diff = i - dow;
      const date = new Date(todayDate);
      date.setDate(todayDate.getDate() + diff);
      const key = date.toLocaleDateString('sv-SE');
      const studied = week.some((item) => item.key === key && item.done);
      return { label: days[i], key, done: studied, isToday: key === today, isFuture: diff > 0 };
    });
  }, [week, today]);
  const achievementTier = (item) => {
    if (item.done) return 'done';
    if (trophies.filter((trophy) => !trophy.done).indexOf(item) === 0) return 'next';
    return 'locked';
  };
  const deckLangs = (id) => {
    const target = decks.find((item) => item.id === id);
    return {
      sourceLang: target?.sourceLang || 'inglês',
      destLang: target?.destLang || 'português',
    };
  };

  const startStudy = (target) => {
    setStudyDeck(target);
    setView('study');
  };
  const openDeck = (id) => {
    setView(id);
    globalThis.requestAnimationFrame?.(() => globalThis.scrollTo?.({ top: 0, behavior: 'smooth' }));
  };

  React.useEffect(() => {
    const target = studyRequest && decks.find((item) => item.id === studyRequest.deckId);
    if (target) startStudy(target);
  }, [studyRequest?.nonce]);

  const completeDeckTasks = (deckId) => {
    if (!deckId) return;
    setPlanItems((previous) => setCompleted(
      Array.isArray(previous) ? previous : [],
      (item) => item.deckId === deckId && !item.completed && (!item.date || item.date <= today),
      true,
    ));
  };

  const addDeck = (event) => {
    event.preventDefault();
    try {
      const created = createDeck(newDeck);
      if (decks.some((item) => item.name.toLocaleLowerCase('pt-BR') === created.name.toLocaleLowerCase('pt-BR'))) {
        throw new Error('Já existe um deck com esse nome');
      }
      setDecks((previous) => [...previous, created]);
      setNewDeck(null);
    } catch (error) {
      say(error.message);
    }
  };

  const patchDeck = (changes) => setDecks((previous) => previous.map((item) => (item.id === view ? { ...item, ...changes } : item)));
  const renameDeck = (event) => {
    event.preventDefault();
    try {
      const { name } = createDeck({ name: renaming });
      patchDeck({ name });
      setRenaming(null);
    } catch (error) {
      say(error.message);
    }
  };
  const removeDeck = () => {
    if (!globalThis.confirm?.(`Excluir o deck "${deck.name}" e seus cartões?`)) return;
    setDecks((previous) => previous.filter((item) => item.id !== deck.id));
    setCards((previous) => previous.filter((card) => card.deckId !== deck.id));
    setMenu(false);
    setView('home');
  };

  const openDraft = () => setDraft(emptyDraft(deck?.id || decks[0]?.id || ''));
  const patchDraft = (changes) => setDraft((current) => ({ ...current, ...changes }));

  const translateInto = async (text, deckId) => {
    if (!score.translateConsent) {
      if (!globalThis.confirm?.('O texto será enviado ao serviço MyMemory para tradução. Continuar?')) return null;
      setScore({ ...score, translateConsent: true });
    }
    const langs = deckLangs(deckId);
    try {
      setTranslating(true);
      return await translateText(text, langs.sourceLang, langs.destLang);
    } catch (error) {
      if (error.message === 'offline' || error instanceof TypeError || error.name === 'AbortError') {
        say('sem conexão: o cartão será marcado para traduzir depois');
        return '';
      }
      say(error.message);
      return null;
    } finally {
      setTranslating(false);
    }
  };

  const translateDraft = async () => {
    const result = await translateInto(draft.front, draft.deckId);
    if (result === null) return;
    patchDraft(result ? { back: result, translateLater: false } : { translateLater: true });
  };

  const translateStored = async (card) => {
    const result = await translateInto(card.front, card.deckId);
    if (result) setCards((previous) => previous.map((item) => (item.id === card.id ? { ...item, back: result, translateLater: false } : item)));
  };

  const submitDraft = (event) => {
    event.preventDefault();
    try {
      const langs = deckLangs(draft.deckId);
      const base = { deckId: draft.deckId, language: langs.sourceLang };
      let created;
      if (draft.batch) {
        created = draft.batchText.split('\n').map((line) => {
          const [front, back] = line.split(/\s*(?:\||\t| - )\s*/);
          return front && back ? createCard({ ...base, front, back }) : null;
        }).filter(Boolean);
        if (!created.length) throw new Error('Use uma linha por cartão: frente - verso');
      } else {
        created = [createCard({
          ...base,
          front: draft.front,
          back: draft.back,
          example: draft.example,
          tags: parseTags(draft.tags),
          translateLater: draft.translateLater,
        })];
      }
      setCards((previous) => [...previous, ...created]);
      say(`${created.length} cartão(ões) adicionado(s)`);
      if (keepOpen) setDraft({ ...emptyDraft(draft.deckId), batch: draft.batch });
      else setDraft(null);
    } catch (error) {
      say(error.message);
    }
  };

  const master = (id) => setCards((previous) => previous.map((card) => {
    if (card.id !== id) return card;
    const safe = normalizeCard(card, today);
    return safe.mastered
      ? { ...safe, box: Math.min(4, safe.box), mastered: false, dueAt: today }
      : masterCard(safe);
  }));
  const moveCard = (id, deckId) => setCards((previous) => previous.map((card) => (card.id === id ? { ...card, deckId } : card)));
  const deleteCard = (id) => {
    if (!globalThis.confirm?.('Excluir este flashcard?')) return;
    setCards((previous) => previous.filter((card) => card.id !== id));
  };
  const toggleSelect = (id) => setSelected((current) => {
    const list = current ?? [];
    return list.includes(id) ? list.filter((item) => item !== id) : [...list, id];
  });
  const bulkMove = (deckId) => {
    setCards((previous) => previous.map((card) => (selected.includes(card.id) ? { ...card, deckId } : card)));
    setSelected(null);
  };
  const bulkDelete = () => {
    if (!globalThis.confirm?.(`Excluir ${selected.length} cartão(ões)?`)) return;
    setCards((previous) => previous.filter((card) => !selected.includes(card.id)));
    setSelected(null);
  };
  const resetScore = () => {
    if (normalizeAnswer(resetting) !== 'zerar') return;
    setResetting(null);
    setStoredScore({ ...DEFAULT_SCORE, dailyGoal: score.dailyGoal, newPerDay: score.newPerDay, translateConsent: score.translateConsent });
    setCards((previous) => previous.map((card) => ({
      ...card, repetitions: 0, reviewHistory: [], box: 1, dueAt: today, hits: 0, misses: 0, firstSeenAt: undefined, mastered: false,
    })));
    setSessions([]);
  };
  const goHome = () => {
    setStudyDeck(null);
    setView('home');
    setMenu(false);
    setRenaming(null);
    setSelected(null);
    setFilter('todos');
  };
  const exitToFlashcards = () => {
    setScrollToFlashcards(true);
    goHome();
  };

  const cardSheet = (
    <Modal
      open={Boolean(draft)}
      onClose={() => setDraft(null)}
      variant={newFocusPresentation === 'drawer' ? 'drawer' : 'default'}
      closeIcon="caret"
      className="flashcard-new-card-modal"
    >
      {draft && (
        <form className="fc-sheet" onSubmit={submitDraft}>
          <h2>novo cartão</h2>
          <button type="submit" className="fc-primary fc-sheet-save"><span>salvar</span></button>
          <label>
            deck
            <select className="fc-dictionary-select" value={draft.deckId} onChange={(event) => patchDraft({ deckId: event.target.value })}>
              {decks.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </label>
          <div className="fc-segment" role="group" aria-label="Modo de criação">
            <button type="button" aria-pressed={!draft.batch} onClick={() => patchDraft({ batch: false })}>um cartão</button>
            <button type="button" aria-pressed={draft.batch} onClick={() => patchDraft({ batch: true })}>em lote</button>
          </div>
          {draft.batch ? (
            <label>
              cartões em lote
              <textarea rows={5} value={draft.batchText} onChange={(event) => patchDraft({ batchText: event.target.value })} placeholder={'ex: incrível - incredible\nfoco - focus'} autoFocus />
              <small>uma linha por cartão, frente e verso separados por “ - ” ou “|”.</small>
            </label>
          ) : (
            <>
              <label>
                frente
                <input className="fc-card-input" value={draft.front} placeholder="ex: casa" onChange={(event) => patchDraft({ front: event.target.value })} autoFocus />
              </label>
              <button type="button" className="fc-secondary" disabled={translating || !draft.front.trim()} onClick={translateDraft}>
                <Translate size={16} aria-hidden="true" />
                {` ${translating ? 'traduzindo…' : 'traduzir'}  ${LANGUAGES[deckLangs(draft.deckId).sourceLang]?.code} → ${LANGUAGES[deckLangs(draft.deckId).destLang]?.code}`}
              </button>
              <label>
                verso
                <input className="fc-card-input" value={draft.back} placeholder="ex: house" onChange={(event) => patchDraft({ back: event.target.value, translateLater: false })} />
              </label>
              {draft.translateLater && <p className="fc-hint">marcado para traduzir depois</p>}
              <label>
                exemplo (opcional)
                <input className="fc-card-input" value={draft.example} placeholder="ex: minha casa é grande" onChange={(event) => patchDraft({ example: event.target.value })} />
              </label>
              <label>
                etiquetas
                <input className="fc-card-input" value={draft.tags} placeholder="#adjetivo" onChange={(event) => patchDraft({ tags: event.target.value })} />
              </label>
            </>
          )}
          <label className="fc-check">
            <input type="checkbox" checked={keepOpen} onChange={(event) => setKeepOpen(event.target.checked)} />
            manter aberto para adicionar vários
          </label>
        </form>
      )}
    </Modal>
  );

  const status = message && <p className="fc-hint" role="status">{message}</p>;

  if (view === 'study') {
    return (
      <FlashcardSession
        key={`${studyDeck?.id || 'all'}-${nonce}`}
        deck={studyDeck}
        decks={decks}
        cards={safeCards}
        setCards={setCards}
        score={score}
        setScore={setScore}
        setSessions={setSessions}
        onReviewed={completeDeckTasks}
        onExit={exitToFlashcards}
        onRestart={() => setNonce((value) => value + 1)}
      />
    );
  }

  if (view === 'placar') {
    return (
      <section className="fc-page fc-placar" aria-label="Placar">
        <div className="fc-placar-nav">
          <span className="fc-placar-nav-title">placar</span>
          <span className="fc-placar-nav-pts">{score.points} pts</span>
          <span className="fc-placar-nav-streak">· 🔥 {score.streak}</span>
        </div>

        <div className="fc-ring-wrap">
          <svg className="fc-ring-svg" viewBox="0 0 170 170" fill="none" aria-hidden="true">
            <circle cx="85" cy="85" r={RING_R} stroke="var(--fc-ring-track, #1a1a1a)" strokeWidth="9" fill="none" strokeDasharray={`${RING_ARC} ${RING_GAP}`} transform={RING_ROTATE} />
            <circle cx="85" cy="85" r={RING_R} stroke="var(--fc-accent, #ff7015)" strokeWidth="9" fill="none" strokeLinecap="round" strokeDasharray={`${ringFill} ${ringEmpty}`} transform={RING_ROTATE} />
            <circle cx="85" cy="17" r="3" fill="var(--fc-ring-tick, #2a2a2a)" transform={RING_ROTATE} />
            <circle cx="85" cy="17" r="3" fill="var(--fc-ring-tick, #2a2a2a)" transform="rotate(-135 85 85)" />
          </svg>
          <div className="fc-ring-inner" aria-label={`${score.points} pontos`}>
            <span className="fc-ring-num">{score.points}</span>
            <span className="fc-ring-unit">pontos</span>
          </div>
        </div>
        <p className="fc-ring-level">
          {`nível ${level} · ${levelTitle(level)} · faltam ${(level * 100) - score.points} pts`}
        </p>

        <div className="fc-streak-card">
          <div className="fc-streak-top">
            <span className="fc-streak-fire" aria-hidden="true">🔥</span>
            <div>
              <div className="fc-streak-num">{`${score.streak} ${score.streak === 1 ? 'dia' : 'dias'}`}</div>
              <div className="fc-streak-sub">continue estudando amanhã</div>
            </div>
          </div>
          <div className="fc-week-strip" role="group" aria-label="Dias da semana">
            {weekStrip.map((item) => (
              <div key={item.key} className={`fc-wd${item.isToday ? ' is-today' : ''}`}>
                <span className="fc-wd-lbl" aria-hidden="true">{item.label}</span>
                <strong className="fc-wd-day" aria-hidden="true">{Number(item.key.slice(8))}</strong>
                <div
                  className={['fc-wd-dot', item.done ? 'is-done' : '', item.isFuture ? 'is-future' : ''].filter(Boolean).join(' ')}
                  aria-label={item.done ? 'estudou' : item.isFuture ? 'futuro' : 'não estudou'}
                >
                  {item.done && <span aria-hidden="true">✓</span>}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="fc-stats-row" role="group" aria-label="Estatísticas">
          <div className="fc-stat">
            <span className="fc-stat-lbl">precisão</span>
            <strong className={`fc-stat-val${stats.accuracy >= 80 ? ' is-ok' : ''}`}>{stats.accuracy == null ? '—' : `${stats.accuracy}%`}</strong>
          </div>
          <div className="fc-stat">
            <span className="fc-stat-lbl">combo</span>
            <strong className="fc-stat-val">{`×${score.best}`}</strong>
          </div>
          <div className="fc-stat">
            <span className="fc-stat-lbl">hoje</span>
            <strong className="fc-stat-val">{`${stats.reviewedToday}/${score.dailyGoal}`}</strong>
          </div>
        </div>

        <div className="fc-inv" role="group" aria-label="Itens">
          {[
            { emoji: '💡', count: hintsLeft(score, today), name: 'dicas', detailName: 'dicas' },
            { emoji: '🛡️', count: score.shields, name: 'escudos', detailName: 'escudos' },
            { emoji: '❄️', count: freezeAvailable(score, today) ? 1 : 0, name: 'freeze', detailName: 'congelar' },
          ].map(({ emoji, count, name, detailName }) => (
            <button key={name} type="button" className={`fc-inv-card${count === 0 ? ' is-empty' : ''}`} onClick={() => setDetail(detailName)}>
              <span className="fc-inv-icon" aria-hidden="true">{emoji}</span>
              <strong className="fc-inv-count">{count}</strong>
              <span className="fc-inv-name">{name}</span>
            </button>
          ))}
        </div>

        <div className="fc-cq-header">
          <span className="fc-cq-label">conquistas</span>
          <span className="fc-cq-count">{`${trophies.filter((item) => item.done).length} / ${trophies.length}`}</span>
        </div>
        <ul className="fc-cq-list" aria-label="Lista de conquistas">
          {trophies.map((item) => {
            const tier = achievementTier(item);
            return (
              <li key={item.id} className={`fc-cq-item is-${tier}`}>
                <div className="fc-cq-ico" aria-hidden="true">{tier === 'done' ? '✓' : tier === 'next' ? '→' : '○'}</div>
                <div className="fc-cq-body">
                  <span className="fc-cq-name">{item.label}</span>
                  <span className="fc-cq-desc">{item.condition}</span>
                  {tier === 'next' && (
                    <div className="fc-cq-bar" aria-hidden="true">
                      <div className="fc-cq-bar-fill" style={{ width: `${Math.min(100, (score.streak / 3) * 100)}%` }} />
                    </div>
                  )}
                </div>
                <span className="fc-cq-pts">{`+${item.reward}`}</span>
              </li>
            );
          })}
        </ul>

        <div className="fc-placar-footer">
          <button type="button" className="fc-placar-reset" onClick={() => setResetting('')} disabled={disabled}>
            <ArrowClockwise size={12} aria-hidden="true" /> zerar placar
          </button>
        </div>

        <Modal open={detail !== null} onClose={() => setDetail(null)} variant="drawer" title={detail || ''} closeIcon="caret" className="flashcard-detail-drawer">
          {detail && ITEM_HELP[detail] && <p className="fc-hint">{ITEM_HELP[detail]}</p>}
        </Modal>
        <Modal open={resetting !== null} onClose={() => setResetting(null)} variant="drawer" title="zerar placar" closeIcon="caret" className="flashcard-reset-drawer">
          <form className="fc-sheet" onSubmit={(event) => { event.preventDefault(); resetScore(); }}>
            <p className="fc-hint">Zera pontos, sequência e progresso dos cartões. Digite "zerar" para confirmar.</p>
            <input aria-label="Confirmação" value={resetting || ''} onChange={(event) => setResetting(event.target.value)} autoComplete="off" />
            <button type="submit" className="fc-primary" disabled={normalizeAnswer(resetting) !== 'zerar'}>zerar</button>
          </form>
        </Modal>
      </section>
    );
  }

  if (deck) {
    const own = safeCards.filter((card) => card.deckId === deck.id);
    const shown = filterCards(own, filter, today);
    const info = deckStats(safeCards, deck.id, today, newCardsPerDayForDeck(safeCards, deck.id, score));
    return (
      <section className="fc-page" aria-label="Deck" style={{ '--fc-accent': deck.color || COLLECTION_COLORS[0] }}>
        <header className="fc-head">
          <button type="button" className="fc-icon fc-deck-gear" aria-label="Configurações do deck" aria-expanded={menu} onClick={() => setMenu((value) => !value)}>
            <Gear size={16} weight="fill" aria-hidden="true" />
          </button>
          {renaming === null ? <h2>{deck.name}</h2> : (
            <form className="fc-inline" onSubmit={renameDeck}>
              <input aria-label="Novo nome do deck" value={renaming} onChange={(event) => setRenaming(event.target.value)} autoFocus />
              <button type="submit" className="fc-primary">salvar</button>
            </form>
          )}
        </header>
        {menu && (
          <div className="fc-menu" role="group" aria-label="Menu do deck">
            <div className="fc-menu-actions">
              <button
                type="button"
                className="fc-link-btn entry-action-edit"
                onClick={() => { setRenaming(deck.name); setMenu(false); }}
                aria-label={`Renomear deck ${deck.name}`}
                title="Renomear deck"
              >
                <PencilSimple size={18} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="fc-link-btn entry-action-delete"
                onClick={removeDeck}
                aria-label={`Excluir deck ${deck.name}`}
                title="Excluir deck"
              >
                <Trash size={18} aria-hidden="true" />
              </button>
            </div>
            <div className="fc-swatches fc-color-swatches" role="group" aria-label="Cor">
              {focusColors.map(({ name, value: color }) => (
                <button key={color} type="button" aria-label={`Cor ${name}`} aria-pressed={deck.color === color} style={{ background: color }} onClick={() => patchDeck({ color })} />
              ))}
            </div>
            <div className="fc-swatches fc-icon-swatches" role="group" aria-label="Ícone">
              {focusIconOptions.map(({ name, label, Icon }) => {
                return (
                  <button key={name} type="button" aria-label={`Ícone ${label}`} aria-pressed={deck.icon === name} onClick={() => patchDeck({ icon: name })}>
                    <Icon size={16} aria-hidden="true" />
                  </button>
                );
              })}
            </div>
            <label className="fc-menu-field">
              idioma de origem
              <select value={deck.sourceLang || 'inglês'} onChange={(event) => patchDeck({ sourceLang: event.target.value })}>
                {Object.keys(LANGUAGES).map((name) => <option key={name}>{name}</option>)}
              </select>
            </label>
            <label className="fc-menu-field">
              idioma de destino
              <select value={deck.destLang || 'português'} onChange={(event) => patchDeck({ destLang: event.target.value })}>
                {Object.keys(LANGUAGES).map((name) => <option key={name}>{name}</option>)}
              </select>
            </label>
          </div>
        )}
        <p className="fc-hint">{`${info.total} cartões`}</p>
        <p className="fc-hint">{`aprendidos ${info.learned} · restantes ${info.remaining}`}</p>
        <div className="fc-filters">
          <button type="button" className="fc-study-now" disabled={disabled} onClick={() => startStudy(deck)}>
            <Play size={14} aria-hidden="true" /> estudar {info.due > 0 && `(${info.due})`}
          </button>
          <div className="fc-segment" role="group" aria-label="Filtro">
            {FILTERS.map(([value, label]) => (
              <button key={value} type="button" aria-pressed={filter === value} onClick={() => setFilter(value)}>{label}</button>
            ))}
          </div>
        </div>
        {selecting && (
          <div className="fc-selection" role="toolbar" aria-label="Seleção múltipla">
            <strong>{`${selected.length} selecionado(s)`}</strong>
            <select aria-label="Mover selecionados" value="" disabled={!selected.length} onChange={(event) => bulkMove(event.target.value)}>
              <option value="" disabled>mover para…</option>
              {decks.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
            <button type="button" disabled={!selected.length} onClick={bulkDelete}>excluir</button>
            <button type="button" onClick={() => setSelected(null)}>cancelar</button>
          </div>
        )}
        {status}
        {shown.length === 0 ? <p className="fc-hint">Nenhum cartão aqui.</p> : (
          <ul className="fc-list">
            {shown.map((card) => (
              <FlashcardRow
                key={card.id}
                card={card}
                decks={decks}
                selecting={selecting}
                selected={Boolean(selected?.includes(card.id))}
                onToggleSelect={toggleSelect}
                onLongPress={(id) => setSelected((current) => (current ?? []).concat(current?.includes(id) ? [] : [id]))}
                onMaster={master}
                onMove={moveCard}
                onDelete={deleteCard}
                onTranslate={translateStored}
              />
            ))}
          </ul>
        )}
        <button type="button" className="fc-fab" aria-label="Novo cartão" disabled={disabled} onClick={openDraft}><Plus size={22} aria-hidden="true" /></button>
        {cardSheet}
      </section>
    );
  }

  return (
    <section className="flashcard-study fc-page" aria-label="Estudo com flashcards">
      <div className="flashcard-study-heading">
        <div className="flashcard-study-title-row">
          <button type="button" className="fc-icon fc-focus-gear" aria-label="Configurações de flashcards" aria-pressed={settings} onClick={() => setSettings((value) => !value)}>
            <Gear size={16} weight="fill" aria-hidden="true" />
          </button>
          <span className="flashcard-study-kicker">flashcards</span>
        </div>
        <div className="flashcard-study-subheading">
          <h2>revisão do dia</h2>
          <span className="flashcard-study-level">{`nível ${level} · ${levelTitle(level)}`}</span>
        </div>
      </div>
      <div className="flashcard-study-progress" aria-hidden="true">
        <span style={{ width: `${score.points % 100}%` }} />
      </div>
      <Modal
        open={settings}
        onClose={() => setSettings(false)}
        variant={newFocusPresentation === 'drawer' ? 'drawer' : 'default'}
        closeIcon="caret"
        className="focus-home-goal-modal fc-settings-modal"
      >
        <div className="fc-settings">
          <label>
            meta diária (cartões)
            <span className="fc-daily-goal-options" role="group" aria-label="Exemplos rápidos de meta diária">
              {[...new Set([...DAILY_GOALS, score.dailyGoal])].sort((a, b) => a - b).map((goal) => (
                <button
                  key={goal}
                  type="button"
                  className={score.dailyGoal === goal ? 'is-selected' : ''}
                  aria-pressed={score.dailyGoal === goal}
                  onClick={() => setDailyGoalFromStepper(goal)}
                >
                  {goal}
                </button>
              ))}
            </span>
          </label>
          <label>
            novos por dia
            <span className="fc-new-per-day-control">
              <input type="number" min="0" max="100" value={score.newPerDay} onChange={(event) => setScore({ ...score, newPerDay: Math.min(100, Math.max(0, Number(event.target.value) || 0)) })} />
              <span>cartões</span>
            </span>
          </label>
          <div className="fc-daily-goal-stepper" role="group" aria-label="Quantidade de cartões">
            <span className="fc-daily-goal-stepper-controls">
              <button
                type="button"
                aria-label="Diminuir quantidade de cartões"
                disabled={score.dailyGoal <= 5}
                onClick={() => setDailyGoalFromStepper(Math.max(5, score.dailyGoal - 5))}
              >
                −
              </button>
              <span className="fc-daily-goal-value" aria-live="polite">{score.dailyGoal}</span>
              <button
                type="button"
                aria-label="Aumentar quantidade de cartões"
                disabled={score.dailyGoal >= 100}
                onClick={() => setDailyGoalFromStepper(Math.min(100, score.dailyGoal + 5))}
              >
                +
              </button>
            </span>
            <span className="fc-daily-goal-label">quantidade de cartões</span>
          </div>
          <button type="button" className="primary start fc-settings-done" onClick={() => setSettings(false)}>
            <span>pronto</span>
          </button>
        </div>
      </Modal>
      <button type="button" className="fc-study-now" disabled={disabled || stats.due === 0} onClick={() => startStudy(null)}>
        <span className="start-icon"><Play size={11} aria-hidden="true" /></span>
        <span><strong>estudar agora ({stats.due})</strong></span>
      </button>
      <div className="fc-week" role="group" aria-label="Sequência da semana">
        {week.map((day) => (
          <span key={day.key} className={`${day.done ? 'is-done ' : ''}${day.key === today ? 'is-today ' : ''}${day.future ? 'is-future' : ''}`}>
            <small>{day.label}</small>
            <strong>{Number(day.key.slice(8))}</strong>
            <b aria-hidden="true">{day.done ? '●' : '·'}</b>
          </span>
        ))}
      </div>
      <button
        type="button"
        className="fc-score-toggle"
        onClick={() => setView('placar')}
        aria-label="Abrir placar detalhado"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="12"
          height="12"
          fill="currentColor"
          viewBox="0 0 256 256"
          aria-hidden="true"
          className="fc-score-toggle-caret"
        >
          <path d="M96 48l80 80-80 80" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="24" />
        </svg>
        <span className="fc-score-toggle-pts">{`${score.points} pts`}</span>
        <span className="fc-score-toggle-streak">{`🔥 ${score.streak} dias`}</span>
      </button>
      {status}

      <div className="flashcard-study-deck-header">
        <span>decks</span>
        <div className="fc-segment" role="group" aria-label="Layout">
          <button type="button" aria-pressed={layout === 'grade'} aria-label="Grade" onClick={() => setLayout('grade')}><GridFour size={14} aria-hidden="true" /></button>
          <button type="button" aria-pressed={layout === 'lista'} aria-label="Lista" onClick={() => setLayout('lista')}><ListBullets size={14} aria-hidden="true" /></button>
        </div>
      </div>
      {decks.length === 0 || safeCards.length === 0 ? (
        <p className="fc-guide">crie seu primeiro cartão ou importe palavras de um link salvo.</p>
      ) : null}
      <ul className={`fc-decks ${layout === 'lista' ? 'is-list' : ''}`}>
        {decks.map((item) => {
          const info = deckStats(safeCards, item.id, today, newCardsPerDayForDeck(safeCards, item.id, score));
          const Icon = ICONS[item.icon] || Folder;
          return (
            <li key={item.id}>
              <button type="button" className="fc-deck" style={{ '--fc-accent': item.color || COLLECTION_COLORS[0] }} onClick={() => openDeck(item.id)}>
                <Icon size={22} aria-hidden="true" />
                <strong>{item.name}</strong>
                <small>{info.total} cartões</small>
                <small>{`${info.due} hoje`}{info.fresh > 0 && <em className="fc-new">novo</em>}</small>
                <span className="fc-bar" aria-label={`${info.progress}% aprendido`}><span style={{ width: `${info.progress}%` }} /></span>
              </button>
            </li>
          );
        })}
        <li className={newDeck !== null ? 'is-creating-deck' : ''}>
          {newDeck === null ? (
            <button type="button" className="fc-deck fc-deck-new" disabled={disabled} onClick={() => setNewDeck({ name: '', sourceLang: 'inglês', destLang: 'português' })}>
              <Plus size={18} aria-hidden="true" /> novo deck
            </button>
          ) : (
            <form className="fc-deck fc-deck-new" onSubmit={addDeck}>
              <div className="focus-home-field">
                <input className="focus-home-input" aria-label="Nome do novo deck" placeholder="nome do deck" value={newDeck.name} onChange={(event) => setNewDeck({ ...newDeck, name: event.target.value })} autoFocus />
              </div>
              <select aria-label="Idioma de origem" value={newDeck.sourceLang} onChange={(event) => setNewDeck({ ...newDeck, sourceLang: event.target.value })}>
                {Object.keys(LANGUAGES).map((name) => <option key={name}>{name}</option>)}
              </select>
              <select aria-label="Idioma de destino" value={newDeck.destLang} onChange={(event) => setNewDeck({ ...newDeck, destLang: event.target.value })}>
                {Object.keys(LANGUAGES).map((name) => <option key={name}>{name}</option>)}
              </select>
              <div className="fc-deck-form-actions">
                <button type="button" className="secondary focus-settings-save" onClick={() => setNewDeck(null)}>
                  cancelar <ArrowCounterClockwise size={16} aria-hidden="true" />
                </button>
                <button type="submit" className="primary start focus-settings-save">criar</button>
              </div>
            </form>
          )}
        </li>
      </ul>
      <button type="button" className="flashcard-study-new-card" disabled={disabled || decks.length === 0} onClick={openDraft}>
        <Plus size={18} /> novo cartão
      </button>
      {cardSheet}
      <Modal
        open={detail !== null}
        onClose={() => setDetail(null)}
        variant="drawer"
        title={detail || ''}
        closeIcon="caret"
        className="flashcard-detail-drawer"
      >
        {detail && ITEM_HELP[detail] && <p className="fc-hint">{ITEM_HELP[detail]}</p>}
        {detail && !ITEM_HELP[detail] && (
          <div className="fc-sheet">
            <div className="fc-segment" role="group" aria-label="Período">
              {[7, 30].map((days) => <button key={days} type="button" aria-pressed={range === days} onClick={() => setRange(days)}>{`${days} dias`}</button>)}
            </div>
            {detail === 'melhor combo' ? <p className="fc-hint">{`seu maior combo foi ${score.best}. Acertos seguidos na mesma sessão aumentam o multiplicador.`}</p> : (
              <div className="fc-chart" role="img" aria-label={`Gráfico dos últimos ${range} dias`}>
                {dailyReviews(safeCards, range, today).map((day) => {
                  const value = detail === 'precisão' ? day.accuracy ?? 0 : day.count;
                  const max = detail === 'precisão' ? 100 : Math.max(1, ...dailyReviews(safeCards, range, today).map((item) => item.count));
                  return <span key={day.key} title={`${day.key}: ${value}${detail === 'precisão' ? '%' : ''}`} style={{ height: `${Math.max(4, (value / max) * 100)}%` }} />;
                })}
              </div>
            )}
          </div>
        )}
      </Modal>
      <Modal
        open={resetting !== null}
        onClose={() => setResetting(null)}
        variant="drawer"
        title="zerar placar"
        closeIcon="caret"
        className="flashcard-reset-drawer"
      >
        <form className="fc-sheet" onSubmit={(event) => { event.preventDefault(); resetScore(); }}>
          <p className="fc-hint">Zera pontos, sequência e o progresso dos cartões. Decks e cartões são mantidos. Dica: exporte um backup em Dados antes. Digite “zerar” para confirmar.</p>
          <input aria-label="Confirmação" value={resetting || ''} onChange={(event) => setResetting(event.target.value)} autoComplete="off" />
          <button type="submit" className="fc-primary" disabled={normalizeAnswer(resetting) !== 'zerar'}>zerar</button>
        </form>
      </Modal>
    </section>
  );
}
