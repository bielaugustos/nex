// Pure clock calculations: a session uses a fixed duration and an absolute deadline.
export const normalizeDuration = (seconds) => Math.max(1, Math.round(Number(seconds) || 1500));

export function remainingAt(timer, now = Date.now()) {
  if (!timer.running || !Number.isFinite(timer.endAt)) return Math.max(0, Number(timer.seconds) || 0);
  return Math.max(0, (timer.endAt - now) / 1000);
}

export function settleTimer(timer, now = Date.now()) {
  if (!timer.running) return timer;
  const remaining = remainingAt(timer, now);
  const total = normalizeDuration(timer.totalDuration);
  const elapsed = Math.min(total, Math.max(0, total - remaining));

  if (remaining <= 0) {
    return {
      ...timer,
      seconds: 0,
      elapsed: total,
      running: false,
      paused: false,
      endAt: null,
      finished: true,
    };
  }

  return { ...timer, seconds: remaining, elapsed, finished: false };
}

export function hasPendingFocusCompletion(timer) {
  const elapsed = Number(timer?.elapsed);
  return Boolean(timer?.finished || (
    Number(timer?.seconds) <= 0
    && elapsed > 0
    && elapsed >= Number(timer?.totalDuration)
  ));
}

export function pauseTimer(timer, now = Date.now()) {
  if (!timer.running) return timer;
  const current = settleTimer(timer, now);
  return current.finished
    ? current
    : { ...current, running: false, paused: true, endAt: null };
}

export function startTimer(timer, now = Date.now()) {
  if (timer.running || timer.finished || Number(timer.seconds) <= 0) return timer;
  const total = !timer.paused && Number(timer.elapsed) <= 0
    ? normalizeDuration(timer.seconds)
    : normalizeDuration(timer.totalDuration || timer.seconds);

  return {
    ...timer,
    running: true,
    paused: false,
    finished: false,
    totalDuration: total,
    endAt: now + timer.seconds * 1000,
  };
}
