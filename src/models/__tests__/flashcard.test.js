import { describe, expect, it } from 'vitest';
import {
  dailyReviews, ACHIEVEMENTS, applyAnswer, claimAchievements, updateDailyStreak, hintsLeft, spendHint, checkTyped, createCard, createDeck, dueCards, finishSession, gradeCard, initialScore, levelOf, newCardsPerDayForDeck, normalizeCard,
} from '../flashcard.js';

const NOW = new Date('2025-03-10T12:00:00');
const base = () => createCard({ deckId: 'd', front: 'ephemeral', back: 'efêmero' });

describe('flashcard model', () => {
  it('moves boxes: acertei +1, difícil mantém, errei volta à 1', () => {
    let card = normalizeCard({ ...base(), box: 2 });
    expect(gradeCard(card, 'acertei', NOW).box).toBe(3);
    expect(gradeCard(card, 'dificil', NOW).box).toBe(2);
    card = { ...card, box: 4 };
    expect(gradeCard(card, 'errei', NOW).box).toBe(1);
  });

  it('applies points and streak bonus every 5 hits', () => {
    let score = { points: 0 };
    let combo = 0;
    for (let i = 0; i < 5; i += 1) {
      const out = applyAnswer(score, 'acertei', { combo });
      score = out.score;
      combo = out.combo;
    }
    expect(score.points).toBe(52);
    expect(applyAnswer(score, 'errei', { combo }).combo).toBe(0);
  });

  it('computes level and migrates legacy points', () => {
    expect(levelOf(120)).toBe(2);
    const legacy = [{ id: '1', front: 'a', back: 'b', reviewHistory: [{ at: 1, correct: true }, { at: 2, correct: false }] }];
    expect(initialScore(legacy).points).toBe(10);
  });

  it('limits new cards per day in the due queue', () => {
    const cards = Array.from({ length: 8 }, (_, i) => createCard({ deckId: 'd', front: `f${i}`, back: 'b' }));
    expect(dueCards(cards, { today: '2025-03-10', newPerDay: 5 })).toHaveLength(5);
    const reviewed = cards.map((card) => ({ ...card, firstSeenAt: '2025-03-09', dueAt: '2025-03-10' }));
    expect(dueCards(reviewed, { today: '2025-03-10', newPerDay: 2 })).toHaveLength(2);
  });

  it('uses the daily goal for a deck first study, then the new-card setting', () => {
    const cards = Array.from({ length: 8 }, (_, i) => createCard({ deckId: 'd', front: `f${i}`, back: 'b' }));
    const score = { dailyGoal: 6, newPerDay: 2 };
    expect(newCardsPerDayForDeck(cards, 'd', score)).toBe(6);
    expect(newCardsPerDayForDeck([{ ...cards[0], firstSeenAt: '2025-03-10' }, ...cards.slice(1)], 'd', score)).toBe(2);
  });

  it('gives session bonus and the daily goal bonus once per day', () => {
    const score = { points: 0, streak: 0, best: 0, dailyGoal: 1 };
    const reviewed = [{ ...base(), reviewHistory: [{ at: NOW.getTime(), correct: true }] }];
    const first = finishSession(score, { cards: reviewed, today: '2025-03-10', answered: 1 });
    expect(first.gained).toBe(70);
    const again = finishSession(first.score, { cards: reviewed, today: '2025-03-10', answered: 1 });
    expect(again.gained).toBe(20);
    expect(finishSession(score, { cards: [], today: '2025-03-10', answered: 0 }).gained).toBe(0);
  });

  it('checks typed answers ignoring accents and case', () => {
    expect(checkTyped('EFEMERO', base())).toBeTruthy();
    expect(checkTyped('balanço / equilíbrio', { ...base(), back: 'balanço / equilíbrio' })).toBeTruthy();
    expect(createDeck({ name: ' inglês ' }).name).toBe('inglês');
  });

  it('scales by mode, new card and box 5 bonuses', () => {
    expect(applyAnswer({}, 'acertei', { mode: 'digitar' }).gained).toBe(15);
    expect(applyAnswer({}, 'acertei', { isNew: true }).gained).toBe(15);
    expect(applyAnswer({}, 'acertei', { box: 5 }).gained).toBe(15);
  });

  it('blocks points for fast answers and repeated cards, and shield forgives an error', () => {
    expect(applyAnswer({}, 'acertei', { responseMs: 300 }).gained).toBe(0);
    expect(applyAnswer({}, 'acertei', { answersToday: 2 }).gained).toBe(0);
    const out = applyAnswer({ shields: 1 }, 'errei', { combo: 6 });
    expect(out.combo).toBe(6);
    expect(out.score.shields).toBe(0);
  });

  it('keeps difficult answers from breaking the combo', () => {
    const out = applyAnswer({}, 'dificil', { combo: 4 });
    expect(out.combo).toBe(4);
    expect(out.gained).toBe(3);
  });

  it('limits hints per day', () => {
    let score = {};
    for (let i = 0; i < 5; i += 1) score = spendHint(score, '2025-03-10');
    expect(hintsLeft(score, '2025-03-10')).toBe(0);
    expect(hintsLeft(score, '2025-03-11')).toBe(3);
  });

  it('counts the daily streak with milestone bonus and a weekly freeze', () => {
    const reviews = (day) => Array.from({ length: 5 }, () => ({ at: `${day}T10:00:00`, correct: true }));
    const cards = [{ ...base(), reviewHistory: [...reviews('2025-03-08'), ...reviews('2025-03-10')] }];
    const prev = { streak: 2, streakDay: '2025-03-08', dailyGoal: 20 };
    const out = updateDailyStreak(prev, { cards, today: '2025-03-10' });
    expect(out.score.streak).toBe(3);
    expect(out.gained).toBe(10);
    expect(out.score.freezeWeek).toBeTruthy();
    const lost = updateDailyStreak({ ...prev, streakDay: '2025-03-05' }, { cards, today: '2025-03-10' });
    expect(lost.score.streak).toBe(1);
  });

  it('unlocks achievements once and pays the reward', () => {
    const first = claimAchievements({ points: 0 }, { cards: [base()], decks: [] });
    expect(first.newly.map((item) => item.id)).toEqual(['first']);
    expect(first.gained).toBe(ACHIEVEMENTS.find((item) => item.id === 'first').reward);
    expect(claimAchievements(first.score, { cards: [base()], decks: [] }).newly).toHaveLength(0);
    const flawless = claimAchievements({ points: 0 }, { cards: [], decks: [], session: { answered: 10, wrong: 0 }, now: new Date('2025-03-10T12:00:00') });
    expect(flawless.newly.map((item) => item.id)).toContain('flawless');
  });

  it('aggregates reviews per day for charts', () => {
    const cards = [{ ...base(), reviewHistory: [{ at: '2025-03-10T10:00:00', correct: true }, { at: '2025-03-10T11:00:00', correct: false }] }];
    const days = dailyReviews(cards, 7, '2025-03-10');
    expect(days).toHaveLength(7);
    expect(days[6]).toMatchObject({ key: '2025-03-10', count: 2, accuracy: 50 });
    expect(days[0].accuracy).toBeNull();
  });
});
