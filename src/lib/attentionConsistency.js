import { sessionMinutes } from './analytics.js';

const dayKey = (timestamp) => {
  const date = new Date(timestamp);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};

export function attentionConsistency(sessions, days = 7, now = new Date()) {
  if (![7, 30, 90].includes(days)) throw new Error('Período inválido');

  const end = new Date(now);
  const start = new Date(end.getFullYear(), end.getMonth(), end.getDate());
  start.setDate(start.getDate() - days + 1);
  const activity = new Map();

  for (let index = 0; index < days; index += 1) {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    const dateKey = dayKey(date.getTime());
    activity.set(dateKey, { date: dateKey, count: 0, seconds: 0, ratings: [] });
  }

  for (const session of Array.isArray(sessions) ? sessions : []) {
    const stamp = Number(session?.timestamp);
    if (!Number.isFinite(stamp) || stamp < start.getTime() || stamp > end.getTime()) continue;
    if (session.phase === 'break' || session.category === 'Descanso') continue;
    const row = activity.get(dayKey(stamp));
    if (!row) continue;
    const seconds = sessionMinutes(session) * 60;
    if (!Number.isFinite(seconds) || seconds < 0) continue;
    row.count += 1;
    row.seconds += seconds;
    const rating = Number(session.rating);
    if (
      session.rating !== null
      && session.rating !== undefined
      && session.rating !== ''
      && Number.isInteger(rating)
      && rating >= 1
      && rating <= 5
    ) {
      row.ratings.push(rating);
    }
  }

  const daily = [...activity.values()].map((row) => ({
    ...row,
    averageRating: row.ratings.length
      ? row.ratings.reduce((total, rating) => total + rating, 0) / row.ratings.length
      : null,
  }));
  const activeDays = daily.filter((row) => row.count > 0).length;
  const allRatings = daily.flatMap((row) => row.ratings);
  let currentStreak = 0;

  for (let index = daily.length - 1; index >= 0; index -= 1) {
    if (index === daily.length - 1 && daily[index].count === 0) continue;
    if (daily[index].count === 0) break;
    currentStreak += 1;
  }

  let longestStreak = 0;
  let streak = 0;
  for (const row of daily) {
    streak = row.count ? streak + 1 : 0;
    longestStreak = Math.max(longestStreak, streak);
  }

  return {
    days,
    daily,
    activeDays,
    consistencyPercent: Math.round((activeDays / days) * 100),
    sessionCount: daily.reduce((total, row) => total + row.count, 0),
    productiveSeconds: Math.round(daily.reduce((total, row) => total + row.seconds, 0)),
    ratedSessions: allRatings.length,
    averageRating: allRatings.length
      ? allRatings.reduce((total, rating) => total + rating, 0) / allRatings.length
      : null,
    currentStreak,
    longestStreak,
  };
}
