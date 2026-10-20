import { CATEGORIES, allowedToSend } from './pushPolicy.mjs';

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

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

export async function dispatchReminders({ reminders, devices, send }, now = new Date()) {
  let attempted = 0;
  let accepted = 0;
  let retired = 0;

  for (const [key, reminder] of reminders) {
    const device = devices.get(reminder.endpoint);
    if (!device) {
      reminders.delete(key);
      retired += 1;
      continue;
    }

    const slot = dueReminder(reminder, device.preferences, now);
    if (!slot) continue;

    reminders.set(key, { ...reminder, lastSlot: slot });
    attempted += 1;
    try {
      await send(device.subscription, reminder.category);
      accepted += 1;
    } catch (error) {
      if ([404, 410].includes(error?.statusCode)) {
        devices.delete(reminder.endpoint);
        reminders.delete(key);
        retired += 1;
      }
    }
  }

  return { attempted, accepted, retired };
}
