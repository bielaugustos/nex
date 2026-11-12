export function summarizeActivities(sessions, goals, now = new Date()) {
  const list = Array.isArray(sessions) ? sessions : [];
  const todayStr = new Date(now).toDateString();
  return (Array.isArray(goals) ? goals : []).filter((goal) => goal && typeof goal === 'object').map((goal) => {
    const own = list.filter((session) => session && session.category === goal.name);
    const minutes = own.reduce((sum, session) => {
      const fromMinutes = Number(session.minutes);
      return sum + (Number.isFinite(session.actualSeconds) && session.actualSeconds >= 0
        ? session.actualSeconds / 60
        : (Number.isFinite(fromMinutes) && fromMinutes > 0 ? fromMinutes : 0));
    }, 0);
    const today = own.some((session) => new Date(session.timestamp).toDateString() === todayStr);
    return {
      name: goal.name,
      color: goal.color,
      count: own.length,
      hours: minutes / 60,
      badge: today ? 'HOJE' : own.length === 0 && list.length > 0 ? 'NOVO' : '',
    };
  });
}

export function recentSessions(sessions, limit = 3) {
  if (!Array.isArray(sessions)) return [];
  return sessions
    .filter((session) => session && session.timestamp !== null && session.timestamp !== ''
      && Number.isFinite(Number(session.timestamp)))
    .sort((a, b) => Number(b.timestamp) - Number(a.timestamp))
    .slice(0, Math.max(0, Number.isFinite(limit) ? limit : 3));
}

export const DAILY_GOAL_HOURS = 4;
export const DEFAULT_DAILY_GOAL_MINUTES = DAILY_GOAL_HOURS * 60;
export const MIN_DAILY_GOAL_MINUTES = 30;
export const MAX_DAILY_GOAL_MINUTES = 720;

export function normalizeDailyGoalMinutes(value) {
  const number = Number(value);
  if (value === null || value === undefined || value === '' || !Number.isFinite(number)) {
    return DEFAULT_DAILY_GOAL_MINUTES;
  }
  return Math.min(MAX_DAILY_GOAL_MINUTES, Math.max(MIN_DAILY_GOAL_MINUTES, Math.round(number)));
}

export function goalProgress(hours, goalHours = DAILY_GOAL_HOURS) {
  const value = Number(hours);
  if (!Number.isFinite(value) || value <= 0 || !(goalHours > 0)) return 0;
  return Math.min(1, value / goalHours);
}

export function firstName(profile) {
  const name = typeof profile?.name === 'string' ? profile.name.trim().split(/\s+/)[0] : '';
  return name ? name.toLocaleLowerCase('pt-BR') : '';
}

export function greetingForHour(hour) {
  if (hour < 5) return 'boa madrugada';
  if (hour < 12) return 'bom dia';
  if (hour < 18) return 'boa tarde';
  return 'boa noite';
}

export function formatFocusHours(hours) {
  const totalMinutes = Math.max(0, Math.round((Number(hours) || 0) * 60));
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  if (h === 0) return `${m}min`;
  return `${h}h${String(m).padStart(2, '0')}`;
}

export function isSessionUnreviewed(session) {
  return Boolean(session)
    && !session.reviewedAt
    && !String(session.note || '').trim()
    && (session.rating === null || session.rating === undefined);
}

export function countUnreviewedSessions(sessions, days = 7, now = Date.now()) {
  if (!Array.isArray(sessions)) return 0;
  const since = now - days * 24 * 60 * 60 * 1000;
  return sessions.filter((session) => (
    isSessionUnreviewed(session) && Number(session.timestamp) >= since
  )).length;
}
