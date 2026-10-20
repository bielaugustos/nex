import test from 'node:test';
import assert from 'node:assert/strict';
import { dispatchReminders } from './reminderScheduler.mjs';

const start = new Date('2026-10-20T12:00:00Z');
const after = new Date('2026-10-20T12:02:00Z');
const prefs = { categories: { focus: true, habits: true, journal: true, career: true }, quietEnabled: false, timezone: 'America/Sao_Paulo' };
const reminder = (category) => ({ endpoint: 'endpoint', deviceId: 'device', category, enabled: true,
  time: '09:00', lastSlot: '2026-10-20', deferredSlot: '2026-10-20', pendingSlot: '2026-10-20',
  pendingSince: start.getTime(), retryCount: 0, nextAttemptAt: start.getTime() });
function fixture() {
  return { reminders: new Map([['device:habits', reminder('habits')], ['device:journal', reminder('journal')]]),
    devices: new Map([['endpoint', { subscription: { endpoint: 'endpoint' }, preferences: prefs, focusUntil: start.getTime() + 60_000 }]]) };
}

test('libera dois avisos adiados com apenas um resumo nativo', async () => {
  const { reminders, devices } = fixture();
  const calls = [];
  const result = await dispatchReminders({ reminders, devices, send: async (...args) => calls.push(args) }, after);
  assert.equal(result.accepted, 1);
  assert.equal(calls.length, 1);
  assert.equal(calls[0][3].title, 'NEXO · Resumo de atividades');
  assert.match(calls[0][3].body, /2 lembretes/);
  assert.equal(reminders.get('device:habits').pendingSlot, null);
  assert.equal(reminders.get('device:journal').pendingSlot, null);
});

test('falha temporária preserva ambos e tenta novamente com mesma identidade', async () => {
  const { reminders, devices } = fixture();
  const calls = [];
  await dispatchReminders({ reminders, devices, send: async (_, __, id) => {
    calls.push(id); throw Object.assign(new Error('offline'), { statusCode: 503 });
  } }, after);
  assert.equal(reminders.get('device:habits').retryCount, 1);
  assert.equal(reminders.get('device:journal').retryCount, 1);
  await dispatchReminders({ reminders, devices, send: async () => { throw Error('should not send'); } }, new Date(after.getTime() + 29_000));
  await dispatchReminders({ reminders, devices, send: async (_, __, id) => calls.push(id) }, new Date(after.getTime() + 30_000));
  assert.deepEqual(calls, [calls[0], calls[0]]);
  assert.equal(reminders.get('device:journal').pendingSlot, null);
});

test('sem resumo quando apenas um lembrete está aguardando', async () => {
  const { reminders, devices } = fixture(); reminders.delete('device:journal');
  const calls = [];
  await dispatchReminders({ reminders, devices, send: async (...args) => calls.push(args) }, after);
  assert.equal(calls.length, 1);
  assert.equal(calls[0][3], undefined);
});

test('durante foco nenhum aviso secundário é enviado', async () => {
  const { reminders, devices } = fixture();
  let calls = 0;
  await dispatchReminders({ reminders, devices, send: async () => { calls++; } }, start);
  assert.equal(calls, 0);
});
