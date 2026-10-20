import test from 'node:test';
import assert from 'node:assert/strict';
import { dispatchReminders } from './reminderScheduler.mjs';
import { openPushStore } from './persistentStore.mjs';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const base = new Date('2026-10-20T12:00:00Z');
const prefs = {
  categories: { habits: true, focus: true },
  quietEnabled: false,
  timezone: 'America/Sao_Paulo',
};
const entry = () => ({
  endpoint: 'e', deviceId: 'd', category: 'habits', time: '09:00', enabled: true,
});
function state() {
  return {
    reminders: new Map([['d:habits', entry()]]),
    devices: new Map([['e', { preferences: prefs, subscription: { endpoint: 'e' } }]]),
  };
}
const advance = (ms) => new Date(base.getTime() + ms);

test('falha 503 preserva pendência e reenvia com id estável uma vez', async () => {
  const { reminders, devices } = state();
  const ids = [];
  let calls = 0;
  const send = async (_, __, id) => {
    ids.push(id);
    if (++calls === 1) throw Object.assign(new Error('unavailable'), { statusCode: 503 });
  };
  assert.equal((await dispatchReminders({ reminders, devices, send }, base)).accepted, 0);
  assert.equal(reminders.get('d:habits').retryCount, 1);
  await dispatchReminders({ reminders, devices, send }, advance(29_000));
  assert.equal(calls, 1);
  assert.equal((await dispatchReminders({ reminders, devices, send }, advance(30_000))).accepted, 1);
  assert.equal(calls, 2);
  assert.deepEqual(ids, ['d:habits:2026-10-20', 'd:habits:2026-10-20']);
  assert.equal(reminders.get('d:habits').pendingSlot, null);
  await dispatchReminders({ reminders, devices, send }, advance(60_000));
  assert.equal(calls, 2);
});

test('falha 410 remove dispositivo e todos os lembretes', async () => {
  const { reminders, devices } = state();
  reminders.set('d:focus', { ...entry(), category: 'focus' });
  await dispatchReminders({
    reminders,
    devices,
    send: async () => {
      throw Object.assign(new Error('gone'), { statusCode: 410 });
    },
  }, base);
  assert.equal(devices.size, 0);
  assert.equal(reminders.size, 0);
});

test('falha definitiva não entra em repetição', async () => {
  const { reminders, devices } = state();
  let calls = 0;
  await dispatchReminders({
    reminders,
    devices,
    send: async () => {
      calls += 1;
      throw Object.assign(new Error('bad'), { statusCode: 400 });
    },
  }, base);
  await dispatchReminders({ reminders, devices, send: async () => { calls += 1; } }, advance(30_000));
  assert.equal(calls, 1);
});

test('foco adia o envio até terminar e não perde o lembrete em falha', async () => {
  const { reminders, devices } = state();
  devices.get('e').focusUntil = base.getTime() + 60_000;
  let calls = 0;
  await dispatchReminders({ reminders, devices, send: async () => { calls += 1; } }, base);
  assert.equal(calls, 0);
  await dispatchReminders({ reminders, devices, send: async () => { calls += 1; } }, advance(61_000));
  assert.equal(calls, 1);
});

test('desativar lembrete limpa pendência', async () => {
  const { reminders, devices } = state();
  await dispatchReminders({
    reminders,
    devices,
    send: async () => { throw new Error('offline'); },
  }, base);
  reminders.set('d:habits', { ...reminders.get('d:habits'), enabled: false });
  await dispatchReminders({ reminders, devices, send: async () => {} }, advance(35_000));
  assert.equal(reminders.get('d:habits').pendingSlot, null);
});

test('fila pendente sobrevive à reabertura de SQLite', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'nexo-push-'));
  const dbPath = join(dir, 'push.sqlite');
  const store = openPushStore(dbPath);
  store.reminders.set('d:habits', entry());
  store.devices.set('e', { preferences: prefs, subscription: { endpoint: 'e' } });
  await dispatchReminders({
    reminders: store.reminders,
    devices: store.devices,
    send: async () => { throw new Error('offline'); },
  }, base);
  assert.equal(store.reminders.get('d:habits').retryCount, 1);
  assert.equal(store.reminders.get('d:habits').pendingSlot, '2026-10-20');
  store.close();
  const reopened = openPushStore(dbPath);
  assert.equal(reopened.reminders.get('d:habits').retryCount, 1);
  assert.equal(reopened.reminders.get('d:habits').pendingSlot, '2026-10-20');
  reopened.close();
  rmSync(dir, { recursive: true, force: true });
});
