export const BOX_INTERVALS = { 1: 1, 2: 2, 3: 4, 4: 8, 5: 16 };
export const GRADES = ['errei', 'dificil', 'acertei'];
export const LANGUAGES = {
  inglês: { code: 'en', voice: 'en-US' },
  espanhol: { code: 'es', voice: 'es-ES' },
  francês: { code: 'fr', voice: 'fr-FR' },
  português: { code: 'pt', voice: 'pt-BR' },
};
export const DEFAULT_SCORE = {
  points: 0, streak: 0, best: 0, dailyGoal: 20, newPerDay: 5, goalDay: '', translateConsent: false,
  streakDay: '', bestStreak: 0, freezeWeek: '', shields: 0, hintsDay: '', hintsUsed: 0, unlocked: {},
};
export const DAILY_GOALS = [10, 20, 30, 50];
export const MODE_MULTIPLIER = { classico: 1, multipla: 0.8, digitar: 1.5, ouvir: 1.5 };
export const HINTS_PER_DAY = 3;
export const MIN_RESPONSE_MS = 800;
export const MAX_ANSWERS_PER_CARD_DAY = 2;
const STREAK_MIN_CARDS = 5;
const STREAK_BONUSES = { 3: 10, 7: 30, 14: 60, 30: 150 };
export const ACHIEVEMENTS = [
  { id: 'first', label: 'primeiro passo', condition: 'criar o 1º cartão', reward: 10 },
  { id: 'gear', label: 'engrenando', condition: '3 dias seguidos', reward: 20 },
  { id: 'iron', label: 'semana de ferro', condition: '7 dias seguidos', reward: 50 },
  { id: 'collector', label: 'colecionador', condition: '50 cartões criados', reward: 40 },
  { id: 'polyglot', label: 'poliglota', condition: '3 decks de idiomas diferentes', reward: 60 },
  { id: 'master', label: 'mestre', condition: '100 cartões na caixa 5', reward: 200 },
  { id: 'flawless', label: 'sem erro', condition: 'sessão de 10+ cartões sem errar', reward: 30 },
  { id: 'early', label: 'madrugador', condition: 'estudar antes das 7h', reward: 10 },
  { id: 'owl', label: 'coruja', condition: 'estudar depois das 23h', reward: 10 },
];
const POINTS = { first: 10, assisted: 5, hard: 3 };
const SESSION_BONUS = 20;
const GOAL_BONUS = 50;
const LEARNED_BOX = 4;

export const dayKey = (date = new Date()) => {
  const pad = (value) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

export const addDays = (key, days) => {
  const [year, month, day] = key.split('-').map(Number);
  return dayKey(new Date(year, month - 1, day + days));
};

export const normalizeAnswer = (value) => String(value || '')
  .trim()
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLocaleLowerCase('pt-BR');

export const cardReviews = (card) => (Array.isArray(card?.reviewHistory)
  ? card.reviewHistory.filter((review) => review && review.at)
  : []);

export const isNewCard = (card) => cardReviews(card).length === 0 && !card.firstSeenAt;

export function normalizeCard(card, today = dayKey()) {
  const repetitions = Number(card.repetitions) || 0;
  const box = Number.isInteger(card.box) && card.box >= 1 && card.box <= 5
    ? card.box
    : Math.min(5, 1 + repetitions);
  return {
    ...card,
    box,
    dueAt: card.dueAt || today,
    example: card.example ?? card.hint ?? '',
    tags: Array.isArray(card.tags) ? card.tags : [],
    hits: Number(card.hits) || 0,
    misses: Number(card.misses) || 0,
    mastered: Boolean(card.mastered),
  };
}

export function createCard({
  front, back, deckId, language = 'inglês', example = '', tags = [], linkId = null,
  translateLater = false, now = new Date(),
}) {
  const cleanFront = String(front ?? '').trim();
  if (!cleanFront) throw new Error('Informe a frente do cartão');
  const cleanBack = String(back ?? '').trim();
  if (!cleanBack && !translateLater) throw new Error('Informe o verso do cartão');
  return {
    id: globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`,
    deckId,
    front: cleanFront,
    back: cleanBack,
    language,
    example: String(example).trim(),
    hint: String(example).trim(),
    tags: parseTags(tags),
    linkId: linkId || null,
    translateLater: Boolean(translateLater && !cleanBack),
    box: 1,
    dueAt: dayKey(now),
    hits: 0,
    misses: 0,
    repetitions: 0,
    reviewHistory: [],
    createdAt: now.toISOString(),
  };
}

export function parseTags(input) {
  const list = Array.isArray(input) ? input : String(input ?? '').split(/[\s,]+/);
  return [...new Set(list.map((tag) => String(tag).trim().replace(/^#+/, '').toLocaleLowerCase('pt-BR')).filter(Boolean))].slice(0, 10);
}

const STARTER_CARDS = [
  ['hello', 'olá', 'Hello, how are you?'],
  ['thank you', 'obrigado(a)', 'Thank you for your help.'],
  ['please', 'por favor', 'Please, sit down.'],
  ['good morning', 'bom dia', 'Good morning, everyone!'],
  ['goodbye', 'tchau', 'Goodbye, see you tomorrow.'],
  ['water', 'água', 'I need a glass of water.'],
  ['to learn', 'aprender', 'I want to learn English.'],
  ['how much is it?', 'quanto custa?', 'Excuse me, how much is it?'],
  ['I don’t understand', 'eu não entendo', 'Sorry, I don’t understand.'],
  ['see you later', 'até logo', 'See you later, my friend!'],
];

/** Cartões de exemplo (inglês → português) para o primeiro deck. */
export function createStarterCards(deckId, now = new Date()) {
  return STARTER_CARDS.map(([front, back, example]) => createCard({
    front, back, example, deckId, language: 'inglês', tags: ['exemplo'], now,
  }));
}

export const ENGINEERING_DECK_ID = 'engineering-starter';

const ENGINEERING_CARDS = [
  ['Lei de Ohm', 'V = R · I: a tensão é igual à resistência vezes a corrente.', 'Com 12 V e 4 Ω, a corrente é 3 A.'],
  ['Segunda lei de Newton', 'F = m · a: a força resultante é a massa vezes a aceleração.', 'Um corpo de 2 kg com 10 N acelera 5 m/s².'],
  ['Tensão (σ)', 'Força aplicada por unidade de área: σ = F / A.', 'Unidade no SI: pascal (Pa).'],
  ['Módulo de Young (E)', 'Razão entre tensão e deformação no regime elástico: E = σ / ε.', 'Mede a rigidez do material.'],
  ['Entropia', 'Medida da desordem de um sistema; em processos isolados, nunca diminui.', 'Segunda lei da termodinâmica.'],
  ['Teorema de Bernoulli', 'Em um fluido ideal, pressão + energia cinética + energia potencial por volume é constante ao longo da linha de corrente.', 'Explica a sustentação de uma asa.'],
  ['Transformada de Laplace', 'Converte equações diferenciais no tempo em equações algébricas no domínio s.', 'Muito usada em controle e circuitos.'],
  ['Complexidade O(n log n)', 'Crescimento do custo proporcional a n · log n.', 'Merge sort e heap sort.'],
  ['Fator de segurança', 'Razão entre a resistência do material e a tensão de projeto.', 'FS = σ_ruptura / σ_admissível.'],
  ['Potência elétrica', 'P = V · I: energia por unidade de tempo.', 'Unidade: watt (W).'],
];

/** Cartões de exemplo de engenharia (conceito → definição). */
export function createEngineeringStarterCards(deckId = ENGINEERING_DECK_ID, now = new Date()) {
  return ENGINEERING_CARDS.map(([front, back, example]) => createCard({
    front, back, example, deckId, language: 'português', tags: ['engenharia', 'exemplo'], now,
  }));
}

export function createDeck({
  name, color = '#ff7015', icon = 'folder', sourceLang = 'inglês', destLang = 'português', id,
}) {
  const clean = String(name ?? '').trim();
  if (!clean) throw new Error('Informe um nome para o deck');
  if (clean.length > 40) throw new Error('Nome do deck muito longo (máx. 40)');
  return {
    id: id ?? (globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`),
    name: clean,
    color,
    icon,
    sourceLang: LANGUAGES[sourceLang] ? sourceLang : 'inglês',
    destLang: LANGUAGES[destLang] ? destLang : 'português',
  };
}

export function pointsForAnswer(grade, { firstTry = true, usedHint = false } = {}) {
  if (grade === 'errei') return 0;
  if (grade === 'dificil') return POINTS.hard;
  return firstTry && !usedHint ? POINTS.first : POINTS.assisted;
}

export function gradeCard(card, grade, now = new Date()) {
  if (!GRADES.includes(grade)) throw new Error('Resposta inválida');
  const base = normalizeCard(card, dayKey(now));
  const box = grade === 'acertei' ? Math.min(5, base.box + 1) : grade === 'dificil' ? base.box : 1;
  const remembered = grade !== 'errei';
  return {
    ...base,
    box,
    mastered: false,
    dueAt: addDays(dayKey(now), BOX_INTERVALS[box]),
    firstSeenAt: base.firstSeenAt || dayKey(now),
    hits: base.hits + (remembered ? 1 : 0),
    misses: base.misses + (remembered ? 0 : 1),
    repetitions: base.repetitions + (grade === 'acertei' ? 1 : 0),
    reviewHistory: [...cardReviews(base), { at: now.toISOString(), correct: remembered, grade }].slice(-100),
  };
}

export function masterCard(card, now = new Date()) {
  const base = normalizeCard(card, dayKey(now));
  return {
    ...base, box: 5, mastered: true, dueAt: addDays(dayKey(now), BOX_INTERVALS[5]), firstSeenAt: base.firstSeenAt || dayKey(now),
  };
}

export const comboMultiplier = (combo) => (combo >= 20 ? 2 : combo >= 10 ? 1.5 : combo >= 5 ? 1.2 : 1);
export const nextComboStep = (combo) => [5, 10, 20].find((step) => combo < step) || null;

export function normalizeScore(score) {
  const base = { ...DEFAULT_SCORE, ...(score || {}) };
  // streak antigo era de acertos seguidos; a sequência diária só vale com streakDay
  if (!base.streakDay) base.streak = 0;
  if (!base.unlocked || typeof base.unlocked !== 'object') base.unlocked = {};
  return base;
}

export function hintsLeft(score, today = dayKey()) {
  const base = normalizeScore(score);
  return Math.max(0, HINTS_PER_DAY - (base.hintsDay === today ? base.hintsUsed : 0));
}

export function spendHint(score, today = dayKey()) {
  const base = normalizeScore(score);
  if (hintsLeft(base, today) <= 0) return base;
  return { ...base, hintsDay: today, hintsUsed: (base.hintsDay === today ? base.hintsUsed : 0) + 1 };
}

export function applyAnswer(score, grade, options = {}) {
  const {
    mode = 'classico', combo = 0, firstTry = true, usedHint = false, isNew = false, box = 1,
    responseMs = Infinity, answersToday = 0, scored = true,
  } = options;
  const base = normalizeScore(score);
  let nextCombo = combo;
  let shieldUsed = false;
  let shields = base.shields;
  if (grade === 'errei') {
    if (shields > 0) {
      shields -= 1;
      shieldUsed = true;
    } else nextCombo = 0;
  } else if (grade === 'acertei') nextCombo += 1;

  const blocked = !scored || responseMs < MIN_RESPONSE_MS || answersToday >= MAX_ANSWERS_PER_CARD_DAY;
  let gained = 0;
  if (!blocked && grade !== 'errei') {
    let points = pointsForAnswer(grade, { firstTry, usedHint });
    if (grade === 'acertei' && box >= 5 && firstTry && !usedHint) points = 15;
    if (isNew) points += 5;
    gained = Math.round(points * (MODE_MULTIPLIER[mode] ?? 1) * comboMultiplier(nextCombo));
  }
  return {
    score: {
      ...base, shields, points: base.points + gained, best: Math.max(base.best, nextCombo),
    },
    gained,
    combo: nextCombo,
    shieldUsed,
    blocked,
  };
}

const daysBetween = (from, to) => {
  const parse = (key) => { const [y, m, d] = key.split('-').map(Number); return Date.UTC(y, m - 1, d); };
  return Math.round((parse(to) - parse(from)) / 86400000);
};
export const weekKey = (key) => {
  const [y, m, d] = key.split('-').map(Number);
  return addDays(key, -((new Date(y, m - 1, d).getDay() + 6) % 7));
};
export const freezeAvailable = (score, today = dayKey()) => normalizeScore(score).freezeWeek !== weekKey(today);

export function updateDailyStreak(score, { cards, today = dayKey() }) {
  const base = normalizeScore(score);
  const needed = Math.min(STREAK_MIN_CARDS, base.dailyGoal);
  if (base.streakDay === today || todayReviewCount(cards, today) < needed) return { score: base, gained: 0 };
  let streak = 1;
  let { freezeWeek } = base;
  if (base.streakDay) {
    const gap = daysBetween(base.streakDay, today);
    const missedWeek = weekKey(addDays(base.streakDay, 1));
    if (gap === 1) streak = base.streak + 1;
    else if (gap === 2 && freezeWeek !== missedWeek) {
      streak = base.streak + 1;
      freezeWeek = missedWeek;
    }
  }
  const gained = STREAK_BONUSES[streak] || 0;
  return {
    score: {
      ...base,
      streak,
      streakDay: today,
      freezeWeek,
      bestStreak: Math.max(base.bestStreak, streak),
      shields: base.shields + (streak % 7 === 0 ? 1 : 0),
      points: base.points + gained,
    },
    gained,
  };
}

export function claimAchievements(score, { cards = [], decks = [], session = null, now = new Date() } = {}) {
  const base = normalizeScore(score);
  const streak = Math.max(base.bestStreak, base.streak);
  const mastered = cards.filter((card) => normalizeCard(card).box >= 5 && !isNewCard(card)).length;
  const hour = now.getHours();
  const met = {
    first: cards.length >= 1,
    gear: streak >= 3,
    iron: streak >= 7,
    collector: cards.length >= 50,
    polyglot: new Set(decks.map((deck) => deck.sourceLang).filter(Boolean)).size >= 3,
    master: mastered >= 100,
    flawless: Boolean(session && session.answered >= 10 && session.wrong === 0),
    early: Boolean(session && session.answered > 0 && hour < 7),
    owl: Boolean(session && session.answered > 0 && hour >= 23),
  };
  const newly = ACHIEVEMENTS.filter((item) => met[item.id] && !base.unlocked[item.id]);
  if (!newly.length) return { score: base, newly, gained: 0 };
  const gained = newly.reduce((sum, item) => sum + item.reward, 0);
  const unlocked = { ...base.unlocked };
  newly.forEach((item) => { unlocked[item.id] = dayKey(now); });
  return { score: { ...base, unlocked, points: base.points + gained }, newly, gained };
}

export function weekDays(cards, today = dayKey()) {
  const counts = {};
  cards.flatMap(cardReviews).forEach((review) => {
    const key = dayKey(new Date(review.at));
    counts[key] = (counts[key] || 0) + 1;
  });
  const start = weekKey(today);
  return ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'].map((label, offset) => {
    const key = addDays(start, offset);
    return { key, label, future: key > today, done: (counts[key] || 0) >= STREAK_MIN_CARDS };
  });
}

export function dailyReviews(cards, days, today = dayKey()) {
  const stats = {};
  cards.flatMap(cardReviews).forEach((review) => {
    const key = dayKey(new Date(review.at));
    const entry = stats[key] || { count: 0, correct: 0 };
    entry.count += 1;
    if (review.correct) entry.correct += 1;
    stats[key] = entry;
  });
  return Array.from({ length: days }, (_, offset) => {
    const key = addDays(today, offset - days + 1);
    const { count = 0, correct = 0 } = stats[key] || {};
    return { key, count, accuracy: count ? Math.round((correct / count) * 100) : null };
  });
}

export function levelTitle(level) {
  if (level <= 2) return 'iniciante';
  if (level <= 4) return 'curioso';
  if (level <= 7) return 'dedicado';
  if (level <= 11) return 'mestre de cartões';
  return 'lenda';
}

export function todayReviewCount(cards, today = dayKey()) {
  return cards.flatMap(cardReviews).filter((review) => dayKey(new Date(review.at)) === today).length;
}

export function finishSession(score, { cards, today = dayKey(), answered }) {
  const base = { ...DEFAULT_SCORE, ...score };
  let gained = answered > 0 ? SESSION_BONUS : 0;
  let goalReached = false;
  if (answered > 0 && base.goalDay !== today && todayReviewCount(cards, today) >= base.dailyGoal) {
    gained += GOAL_BONUS;
    goalReached = true;
  }
  const withGoal = { ...base, points: base.points + gained, goalDay: goalReached ? today : base.goalDay };
  const daily = answered > 0 ? updateDailyStreak(withGoal, { cards, today }) : { score: withGoal, gained: 0 };
  return {
    score: daily.score,
    gained: gained + daily.gained,
    goalReached,
    streakBonus: daily.gained,
  };
}

export const levelOf = (points) => 1 + Math.floor(Math.max(0, points) / 100);

export function initialScore(cards) {
  const legacy = cards.flatMap(cardReviews);
  const points = legacy.filter((review) => review.correct).length * 10;
  let streak = 0;
  let best = 0;
  [...legacy].sort((a, b) => new Date(a.at) - new Date(b.at)).forEach((review) => {
    streak = review.correct ? streak + 1 : 0;
    best = Math.max(best, streak);
  });
  return { ...DEFAULT_SCORE, points, best };
}

export function weeklyAccuracy(cards, now = new Date()) {
  const since = now.getTime() - 7 * 86400000;
  const reviews = cards.flatMap(cardReviews).filter((review) => new Date(review.at).getTime() >= since);
  if (!reviews.length) return null;
  return Math.round((reviews.filter((review) => review.correct).length / reviews.length) * 100);
}

export function dueCards(cards, { deckId = null, today = dayKey(), newPerDay = 5 } = {}) {
  const scoped = cards.filter((card) => !deckId || card.deckId === deckId).map((card) => normalizeCard(card, today));
  const reviewing = scoped.filter((card) => !isNewCard(card) && card.dueAt <= today);
  const introduced = scoped.filter((card) => card.firstSeenAt === today).length;
  const fresh = scoped.filter(isNewCard).slice(0, Math.max(0, newPerDay - introduced));
  return [...reviewing, ...fresh].slice(0, Math.max(0, newPerDay));
}

export function newCardsPerDayForDeck(cards, deckId, score) {
  const configured = Number(score?.newPerDay);
  const dailyGoal = Number(score?.dailyGoal);
  const newPerDay = Number.isFinite(configured) ? Math.max(0, configured) : DEFAULT_SCORE.newPerDay;
  if (!deckId) return newPerDay;
  const studied = cards.some((card) => card.deckId === deckId && !isNewCard(card));
  if (studied) return newPerDay;
  return Number.isFinite(dailyGoal) ? Math.max(0, dailyGoal) : DEFAULT_SCORE.dailyGoal;
}

export function deckStats(cards, deckId, today = dayKey(), newPerDay = 5) {
  const own = cards.filter((card) => card.deckId === deckId).map((card) => normalizeCard(card, today));
  const learned = own.filter((card) => card.box >= LEARNED_BOX && !isNewCard(card)).length;
  return {
    total: own.length,
    learned,
    remaining: own.length - learned,
    due: dueCards(cards, { deckId, today, newPerDay }).length,
    fresh: own.filter(isNewCard).length,
    progress: own.length ? Math.round((learned / own.length) * 100) : 0,
  };
}

export function filterCards(cards, filter, today = dayKey()) {
  if (filter === 'dificeis') return cards.filter((card) => card.misses > card.hits || (card.box === 1 && !isNewCard(card)));
  if (filter === 'vencidos') return cards.filter((card) => normalizeCard(card, today).dueAt <= today);
  return cards;
}

export function pickOptions(card, deckCards, random = Math.random) {
  const pool = [...new Set(deckCards.filter((item) => item.id !== card.id && item.back).map((item) => item.back))]
    .filter((back) => normalizeAnswer(back) !== normalizeAnswer(card.back));
  const wrong = pool.sort(() => random() - 0.5).slice(0, 3);
  return [...wrong, card.back].sort(() => random() - 0.5);
}

export function checkTyped(answer, card) {
  const given = normalizeAnswer(answer);
  if (!given) return false;
  const expected = normalizeAnswer(card.back);
  if (expected === given) return true;
  return String(card.back).split(/[,;/]/).some((option) => normalizeAnswer(option) === given);
}

export const achievements = (score) => {
  const unlocked = normalizeScore(score).unlocked;
  return ACHIEVEMENTS.map((item) => ({ ...item, done: Boolean(unlocked[item.id]) }));
};

export function buildSessionRecord({ deckId, correct, wrong, points, startedAt, now = new Date() }) {
  return {
    id: globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`,
    deckId: deckId || null,
    date: dayKey(now),
    points,
    correct,
    wrong,
    durationSec: Math.max(0, Math.round((now.getTime() - startedAt) / 1000)),
  };
}
