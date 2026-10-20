import test from 'node:test';
import assert from 'node:assert/strict';
import {
  dispatchReminders, dueReminder, localSlot, validReminder,
} from './reminderScheduler.mjs';

const at = new Date('2026-10-20T12:00:00Z');

test('valida lembrete e calcula o minuto no fuso do dispositivo', () => {
  assert.equal(validReminder({
    category: 'focus',
    time: '09:00',
    enabled: true,
  }), true);
  assert.equal(validReminder({
    category: 'unknown',
    time: '09:00',
    enabled: true,
  }), false);
  assert.deepEqual(localSlot('America/Sao_Paulo', at), {
    day: '2026-10-20',
    time: '09:00',
  });
});

test('não dispara fora do minuto, em silêncio ou após tentativa do dia', () => {
  const preferences = {
    categories: { focus: true },
    quietEnabled: false,
    timezone: 'America/Sao_Paulo',
  };
  assert.equal(dueReminder({
    category: 'focus',
    time: '09:00',
    enabled: true,
  }, preferences, at), '2026-10-20');
  assert.equal(dueReminder({
    category: 'focus',
    time: '09:00',
    enabled: true,
    lastSlot: '2026-10-20',
  }, preferences, at), null);
  assert.equal(dueReminder({
    category: 'focus',
    time: '09:01',
    enabled: true,
  }, preferences, at), null);
});

test('marca antes do envio e remove dispositivo expirado', async () => {
  const reminders = new Map([
    ['device:focus', {
      endpoint: 'endpoint',
      deviceId: 'device',
      category: 'focus',
      time: '09:00',
      enabled: true,
    }],
  ]);
  const devices = new Map([
    ['endpoint', {
      preferences: {
        categories: { focus: true },
        quietEnabled: false,
        timezone: 'America/Sao_Paulo',
      },
      subscription: { endpoint: 'https://push.example/device' },
    }],
  ]);
  const calls = [];
  const result = await dispatchReminders({
    reminders,
    devices,
    send: async () => {
      calls.push(reminders.get('device:focus').lastSlot);
      const error = new Error('gone');
      error.statusCode = 410;
      throw error;
    },
  }, at);

  assert.deepEqual(calls, ['2026-10-20']);
  assert.deepEqual(result, { attempted: 1, accepted: 0, retired: 1 });
  assert.equal(devices.size, 0);
  assert.equal(reminders.size, 0);
});
