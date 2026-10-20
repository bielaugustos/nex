import test from 'node:test';
import assert from 'node:assert/strict';
import { dispatchReminders } from './reminderScheduler.mjs';
const base = new Date('2026-10-20T12:00:00Z');
const prefs = { categories: { focus: true, habits: true }, quietEnabled: false, timezone: 'America/Sao_Paulo' };
const entry = (category) => ({ endpoint: 'e', deviceId: 'd', category, time: '09:00', enabled: true });
function state(category, focusUntil) {
  return { reminders: new Map([['d:' + category, entry(category)]]), devices: new Map([['e', { focusUntil, preferences: prefs, subscription: { endpoint: 'e' } }]]) };
}
test('lembrete de hábitos aguarda o término do foco e é enviado uma única vez', async () => {
  const { reminders, devices } = state('habits', base.getTime() + 60_000);
  let sent = 0; const send = async () => { sent += 1; };
  await dispatchReminders({ reminders, devices, send }, base);
  assert.equal(sent, 0); assert.equal(reminders.get('d:habits').deferredSlot, '2026-10-20');
  await dispatchReminders({ reminders, devices, send }, new Date(base.getTime() + 61_000));
  assert.equal(sent, 1);
  await dispatchReminders({ reminders, devices, send }, new Date(base.getTime() + 91_000));
  assert.equal(sent, 1);
});
test('categoria Foco não é adiada pela janela', async () => {
  const { reminders, devices } = state('focus', base.getTime() + 60_000);
  let sent = 0; await dispatchReminders({ reminders, devices, send: async () => { sent += 1; } }, base);
  assert.equal(sent, 1);
});
test('horário de rotina sem foco continua igual', async () => {
  const { reminders, devices } = state('habits', null);
  let sent = 0; await dispatchReminders({ reminders, devices, send: async () => { sent += 1; } }, base);
  assert.equal(sent, 1);
});
