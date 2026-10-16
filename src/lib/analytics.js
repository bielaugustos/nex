export const sessionMinutes = (session) =>
  Number.isFinite(session.actualSeconds) && session.actualSeconds >= 0
    ? session.actualSeconds / 60
    : (Number(session.minutes) || 0);

export function hoursToday(sessions) {
  const today = new Date().toDateString();
  const total = sessions
    .filter((s) => new Date(s.timestamp).toDateString() === today)
    .reduce((sum, s) => sum + sessionMinutes(s), 0);
  return total / 60;
}

export function hoursThisWeek(sessions) {
  const now = new Date();
  const weekAgo = new Date(now);
  weekAgo.setDate(now.getDate() - 7);
  const total = sessions
    .filter((s) => s.timestamp >= weekAgo.getTime())
    .reduce((sum, s) => sum + sessionMinutes(s), 0);
  return total / 60;
}

export function hoursLastWeek(sessions) {
  const now = new Date();
  const weekStart = new Date(now);
  weekStart.setDate(now.getDate() - 7);
  const twoWeeksAgo = new Date(now);
  twoWeeksAgo.setDate(now.getDate() - 14);
  const total = sessions
    .filter((s) => s.timestamp >= twoWeeksAgo.getTime() && s.timestamp < weekStart.getTime())
    .reduce((sum, s) => sum + sessionMinutes(s), 0);
  return total / 60;
}

export function weeklyTrend(current, previous) {
  if (previous === 0) {
    return current > 0 ? '+100%' : '0%';
  }
  const pct = ((current - previous) / previous) * 100;
  return (pct >= 0 ? '+' : '') + Math.round(pct) + '%';
}

export function dailyBars(sessions, maxHours = 8) {
  const now = new Date();
  const nowTimestamp = now.getTime();
  const weekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  weekStart.setDate(weekStart.getDate() - weekStart.getDay());
  const bars = [];
  for (let i = 0; i < 7; i++) {
    const dayStart = new Date(weekStart);
    dayStart.setDate(weekStart.getDate() + i);
    const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);
    const total = sessions
      .filter(
        (s) =>
          s.timestamp >= dayStart.getTime() &&
          s.timestamp < dayEnd.getTime() &&
          s.timestamp <= nowTimestamp
      )
      .reduce((sum, s) => sum + sessionMinutes(s), 0);
    const hours = total / 60;
    bars.push(Math.max(10, Math.round((hours / maxHours) * 100)));
  }
  return bars;
}

export function dailyBarActivity(sessions) {
  const now = new Date();
  const nowTimestamp = now.getTime();
  const weekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  weekStart.setDate(weekStart.getDate() - weekStart.getDay());
  const activity = [];
  for (let i = 0; i < 7; i++) {
    const dayStart = new Date(weekStart);
    dayStart.setDate(weekStart.getDate() + i);
    const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);
    activity.push(
      sessions.some(
        (s) =>
          s.timestamp >= dayStart.getTime() &&
          s.timestamp < dayEnd.getTime() &&
          s.timestamp <= nowTimestamp
      )
    );
  }
  return activity;
}

export function currentStreak(sessions) {
  const now = new Date();
  const todayStr = now.toDateString();
  let streak = 0;
  for (let i = 0; i < 365; i++) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    const dayStr = d.toDateString();
    const hasSession = sessions.some(
      (s) => new Date(s.timestamp).toDateString() === dayStr
    );
    if (hasSession) {
      streak++;
    } else if (dayStr === todayStr) {
      continue;
    } else {
      break;
    }
  }
  return streak;
}
