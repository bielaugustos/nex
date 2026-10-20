import test from 'node:test';
import assert from 'node:assert/strict';
import { openPushStore } from './persistentStore.mjs';
import { createDeliveryDiagnostics } from './deliveryDiagnostics.mjs';
import { dispatchReminders } from './reminderScheduler.mjs';

const prefs = {
  categories: { habits: true, focus: true, journal: true, career: true },
  quietEnabled: false,
  timezone: 'America/Sao_Paulo',
};
const now = new Date('2026-10-20T12:00:00Z');
function state() {
  return {
    reminders: new Map([['d:habits', {
      endpoint: 'private-endpoint',
      deviceId: 'd',
      category: 'habits',
      time: '09:00',
      enabled: true,
    }]]),
    devices: new Map([['private-endpoint', {
      preferences: prefs,
      subscription: { endpoint: 'private-endpoint' },
    }]]),
  };
}

test('auditoria agrega eventos sem armazenar endpoint e dados pessoais', async () => {
  const store = openPushStore(':memory:');
  const diag = createDeliveryDiagnostics(store.deliveryEvents, () => now.getTime());
  const { reminders, devices } = state();
  await dispatchReminders({ reminders, devices, send: async () => {}, onEvent: diag.record }, now);
  const report = diag.report();
  assert.equal(report.counts.queued, 1);
  assert.equal(report.counts.attempt, 1);
  assert.equal(report.counts.accepted, 1);
  assert.equal(report.retained, 3);
  assert.ok(!JSON.stringify(report).includes('private-endpoint'));
  store.close();
});

test('reenvio gera evento retry e evita armazenar erro livre', async () => {
  const store = openPushStore(':memory:');
  const diag = createDeliveryDiagnostics(store.deliveryEvents, () => now.getTime());
  const { reminders, devices } = state();
  await dispatchReminders({
    reminders,
    devices,
    send: async () => {
      throw Object.assign(new Error('private secret'), { statusCode: 503 });
    },
    onEvent: diag.record,
  }, now);
  const report = diag.report();
  assert.equal(report.counts.retry, 1);
  assert.equal(report.events.find((event) => event.outcome === 'retry').reason, 'retryable');
  assert.ok(!JSON.stringify(report).includes('private secret'));
  store.close();
});

test('histórico limita 200 eventos, apresenta no máximo 100 e não permite conteúdo livre', () => {
  const store = openPushStore(':memory:');
  let time = now.getTime();
  const diag = createDeliveryDiagnostics(store.deliveryEvents, () => time++);
  for (let i = 0; i < 215; i++) diag.record({ outcome: 'accepted', category: 'career', extra: 'private' });
  diag.record({ outcome: 'unknown', category: 'career' });
  const report = diag.report(9999);
  assert.equal(report.retained, 200);
  assert.equal(report.events.length, 100);
  assert.equal(report.counts.accepted, 200);
  assert.ok(!JSON.stringify(report).includes('private'));
  store.close();
});
