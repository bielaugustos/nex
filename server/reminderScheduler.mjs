import { CATEGORIES, allowedToSend } from './pushPolicy.mjs';

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;
export const RETRY_DELAYS_MS = Object.freeze([30_000, 60_000, 120_000, 300_000, 600_000]);
const MAX_PENDING_AGE_MS = 24 * 60 * 60 * 1000;

export function validReminder(input) {
  return input
    && typeof input === 'object'
    && CATEGORIES.includes(input.category)
    && HHMM.test(input.time)
    && typeof input.enabled === 'boolean';
}

export function localSlot(timezone, at = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(at);
  const get = (type) => parts.find((part) => part.type === type)?.value;
  return {
    day: `${get('year')}-${get('month')}-${get('day')}`,
    time: `${get('hour')}:${get('minute')}`,
  };
}

export function dueReminder(reminder, preferences, at = new Date()) {
  if (!reminder?.enabled || !validReminder(reminder)) return null;
  if (!allowedToSend(preferences, reminder.category, at)) return null;
  const slot = localSlot(preferences.timezone, at);
  if (slot.time !== reminder.time || reminder.lastSlot === slot.day) return null;
  return slot.day;
}

export function retryablePushError(error) {
  const status = Number(error?.statusCode);
  return !status || [408, 425, 429].includes(status) || status >= 500;
}

function clearPending(reminder) {
  return {
    ...reminder,
    deferredSlot: null,
    pendingSlot: null,
    pendingSince: null,
    retryCount: 0,
    nextAttemptAt: null,
  };
}

// Delivery is at-least-once on uncertain network failures. The push service
// may accept a message before an error is observed, so the stable payload id
// allows the service worker to collapse repeat deliveries by notification tag.
export async function dispatchReminders({ reminders, devices, send, onEvent = () => {} }, now = new Date()) {
  const event = (category, outcome, reason = 'none', attempt = 0) => {
    try {
      onEvent({ category, outcome, reason, attempt });
    } catch {
      // Diagnostics must not break delivery.
    }
  };
  let attempted = 0;
  let accepted = 0;
  let retired = 0;
  const nowMs = now.getTime();

  // Collapse two or more focus-deferred routine reminders into one Push per
  // device. Individual pending entries remain durable until the Push service
  // accepts the summary; retries keep a stable delivery identity.
  const deferredByEndpoint = new Map();
  for (const [key, reminder] of reminders) {
    const device = devices.get(reminder.endpoint);
    if (!device || !reminder.enabled || !reminder.deferredSlot
      || !reminder.pendingSlot || reminder.category === 'focus'
      || Number(device.focusUntil) > nowMs
      || nowMs - (Number(reminder.pendingSince) || nowMs) > MAX_PENDING_AGE_MS
      || !allowedToSend(device.preferences, reminder.category, now)) continue;
    const entries = deferredByEndpoint.get(reminder.endpoint) || [];
    entries.push([key, reminder]);
    deferredByEndpoint.set(reminder.endpoint, entries);
  }
  for (const [endpoint, entries] of deferredByEndpoint) {
    if (entries.length < 2 || entries.some(([, item]) => nowMs < (Number(item.nextAttemptAt) || 0))) continue;
    const device = devices.get(endpoint);
    if (!device) continue;
    const digestKey = `digest:${entries.map(([key, item]) => `${key}:${item.pendingSlot}`).sort().join('|')}`;
    const categories = [...new Set(entries.map(([, item]) => item.category))];
    const description = { habits: 'Regras', journal: 'Notas', career: 'Vagas' };
    const names = categories.map((category) => description[category] || category).join(', ');
    const info = {
      title: 'NEXO · Resumo de atividades',
      body: `${entries.length} lembretes aguardaram seu foco (${names}). Abra o NEXO para conferir.`,
    };
    attempted += 1;
    event(entries[0][1].category, 'attempt', 'digest', Math.max(...entries.map(([, item]) => item.retryCount || 0)));
    try {
      await send(device.subscription, entries[0][1].category, digestKey, info);
      accepted += 1;
      event(entries[0][1].category, 'accepted', 'digest');
      for (const [key] of entries) reminders.set(key, clearPending(reminders.get(key)));
    } catch (error) {
      if ([404, 410].includes(error?.statusCode)) {
        devices.delete(endpoint);
        for (const [key, item] of reminders) if (item.endpoint === endpoint) reminders.delete(key);
        event(entries[0][1].category, 'retired', 'subscription_gone');
        retired += 1;
      } else if (retryablePushError(error) && entries.every(([, item]) => (item.retryCount || 0) < RETRY_DELAYS_MS.length)) {
        const retry = Math.max(...entries.map(([, item]) => item.retryCount || 0));
        event(entries[0][1].category, 'retry', 'digest', retry + 1);
        for (const [key] of entries) reminders.set(key, {
          ...reminders.get(key), retryCount: retry + 1,
          nextAttemptAt: nowMs + RETRY_DELAYS_MS[retry],
        });
      } else {
        event(entries[0][1].category, 'discarded', 'digest_failed');
        for (const [key] of entries) reminders.set(key, clearPending(reminders.get(key)));
      }
    }
  }

  for (const [key, original] of reminders) {
    const device = devices.get(original.endpoint);
    if (!device) {
      reminders.delete(key);
      event(original.category, 'retired', 'device_missing');
      retired += 1;
      continue;
    }
    if (!original.enabled) {
      if (original.pendingSlot || original.deferredSlot) {
        reminders.set(key, clearPending(original));
        event(original.category, 'cancelled', 'disabled');
      }
      continue;
    }

    let reminder = original;
    const focusActive = Number(device.focusUntil) > nowMs;
    const routine = reminder.category !== 'focus';
    const due = dueReminder(reminder, device.preferences, now);
    if (due && !reminder.pendingSlot && !reminder.deferredSlot) {
      reminder = {
        ...reminder,
        lastSlot: due,
        pendingSlot: due,
        pendingSince: nowMs,
        retryCount: 0,
        nextAttemptAt: nowMs,
      };
      if (focusActive && routine) reminder.deferredSlot = due;
      reminders.set(key, reminder);
      event(reminder.category, 'queued');
      if (focusActive && routine) event(reminder.category, 'deferred', 'focus_active');
    }
    // Compatibility with deferred entries created by 30.14.3.
    if (!reminder.pendingSlot && reminder.deferredSlot) {
      reminder = {
        ...reminder,
        pendingSlot: reminder.deferredSlot,
        pendingSince: nowMs,
        retryCount: 0,
        nextAttemptAt: nowMs,
      };
      reminders.set(key, reminder);
    }
    if (!reminder.pendingSlot) continue;
    if (nowMs - (Number(reminder.pendingSince) || nowMs) > MAX_PENDING_AGE_MS) {
      reminders.set(key, clearPending(reminder));
      event(reminder.category, 'discarded', 'expired');
      continue;
    }
    if ((focusActive && routine)
      || !allowedToSend(device.preferences, reminder.category, now)
      || nowMs < (Number(reminder.nextAttemptAt) || 0)) continue;

    attempted += 1;
    event(reminder.category, 'attempt', 'none', reminder.retryCount || 0);
    try {
      // stable id across retries; do not put endpoint or subscription in payload
      await send(device.subscription, reminder.category, `${key}:${reminder.pendingSlot}`);
      accepted += 1;
      event(reminder.category, 'accepted', 'none', reminder.retryCount || 0);
      reminders.set(key, clearPending(reminder));
    } catch (error) {
      if ([404, 410].includes(error?.statusCode)) {
        devices.delete(reminder.endpoint);
        for (const [otherKey, other] of reminders) {
          if (other.endpoint === reminder.endpoint) reminders.delete(otherKey);
        }
        event(reminder.category, 'retired', 'subscription_gone');
        retired += 1;
      } else if (retryablePushError(error) && (reminder.retryCount || 0) < RETRY_DELAYS_MS.length) {
        const retries = reminder.retryCount || 0;
        event(reminder.category, 'retry', 'retryable', retries + 1);
        reminders.set(key, {
          ...reminder,
          retryCount: retries + 1,
          nextAttemptAt: nowMs + RETRY_DELAYS_MS[retries],
        });
      } else {
        event(
          reminder.category,
          'discarded',
          retryablePushError(error) ? 'retry_exhausted' : 'permanent_error',
          reminder.retryCount || 0,
        );
        reminders.set(key, clearPending(reminder));
      }
    }
  }
  return { attempted, accepted, retired };
}
