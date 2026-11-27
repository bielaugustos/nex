import { describe, expect, it } from 'vitest';
import {
  hasPendingFocusCompletion, startTimer, pauseTimer, settleTimer,
} from './focusClock';

const idle = {
  seconds: 60,
  elapsed: 0,
  totalDuration: 60,
  running: false,
  paused: false,
  finished: false,
  endAt: null,
};

describe('focus clock', () => {
  it('pauses without counting time away', () => {
    const started = startTimer(idle, 100000);
    const paused = pauseTimer(started, 112500);
    expect(paused.seconds).toBe(47.5);

    const resumed = startTimer(paused, 900000);
    expect(settleTimer(resumed, 910000).seconds).toBe(37.5);
  });

  it('finishes once and does not restart completed timer', () => {
    const finished = settleTimer(startTimer(idle, 100000), 160001);
    expect(finished.finished).toBe(true);
    expect(finished.seconds).toBe(0);
    expect(hasPendingFocusCompletion(finished)).toBe(true);
    expect(startTimer(finished, 200000)).toEqual(finished);
  });

  it('recognizes completed sessions saved before the pending-finish marker existed', () => {
    expect(hasPendingFocusCompletion({
      ...idle,
      seconds: 0,
      elapsed: 60,
      finished: false,
    })).toBe(true);
    expect(hasPendingFocusCompletion(idle)).toBe(false);
  });

  it('reconciles a running session after a reload', () => {
    const stored = JSON.parse(JSON.stringify(startTimer(idle, 100000)));
    expect(settleTimer(stored, 130000).seconds).toBe(30);
  });

  it('uses the remaining duration when an idle timer has a stale total', () => {
    const stale = { ...idle, seconds: 60, totalDuration: 1500 };
    const started = startTimer(stale, 100000);
    expect(started.totalDuration).toBe(60);
    expect(settleTimer(started, 110000).elapsed).toBe(10);
  });

  it('finishes a short onboarding session measured in seconds', () => {
    const shortSession = { ...idle, seconds: 3, totalDuration: 3 };
    const started = startTimer(shortSession, 100000);
    const finished = settleTimer(started, 103000);

    expect(finished.finished).toBe(true);
    expect(finished.totalDuration).toBe(3);
    expect(finished.elapsed).toBe(3);
  });
});
