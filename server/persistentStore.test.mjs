import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openPushStore } from './persistentStore.mjs';

test('persiste dispositivos e sessões entre reaberturas', () => {
  const directory = mkdtempSync(join(tmpdir(), 'nexo-push-test-'));
  const filename = join(directory, 'data.sqlite');
  try {
    let store = openPushStore(filename);
    store.devices.set('https://push.example/abc', {
      ownerId: 'userA',
      preferences: { categories: { focus: true } },
    });

    test('persiste preferências atualizadas após reabrir o banco', () => {
      const directory = mkdtempSync(join(tmpdir(), 'nexo-push-preferences-'));
      const filename = join(directory, 'data.sqlite');
      try {
        let store = openPushStore(filename);
        store.devices.set('https://push.example/preferences', {
          ownerId: 'userA',
          subscription: { endpoint: 'https://push.example/preferences' },
          preferences: { categories: { focus: true } },
        });
        store.devices.set('https://push.example/preferences', {
          ...store.devices.get('https://push.example/preferences'),
          preferences: { categories: { focus: false, habits: true } },
        });
        store.close();

        store = openPushStore(filename);
        assert.deepEqual(
          store.devices.get('https://push.example/preferences').preferences.categories,
          { focus: false, habits: true },
        );
        store.close();
      } finally {
        rmSync(directory, { recursive: true, force: true });
      }
    });
    store.sessions.set('session-hash', { ownerId: 'userA', expiry: Date.now() + 50_000 });
    store.close();

    store = openPushStore(filename);
    assert.equal(store.devices.get('https://push.example/abc').ownerId, 'userA');
    assert.equal(
      store.devices.get('https://push.example/abc').preferences.categories.focus,
      true,
    );
    assert.equal(store.sessions.get('session-hash').ownerId, 'userA');
    assert.equal([...store.devices].length, 1);
    store.close();
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test('remove convites e sessões expirados, preservando dispositivos', () => {
  const store = openPushStore(':memory:');
  store.invites.set('old-invite', { ownerId: 'userA', expiry: 1_000 });
  store.sessions.set('old-session', { ownerId: 'userA', expiry: 1_000 });
  store.sessions.set('valid-session', { ownerId: 'userA', expiry: 3_000 });
  store.devices.set('endpoint', { ownerId: 'userA' });

  assert.equal(store.expire(2_000), 2);
  assert.equal(store.invites.get('old-invite'), undefined);
  assert.equal(store.sessions.get('old-session'), undefined);
  assert.equal(store.sessions.get('valid-session').ownerId, 'userA');
  assert.equal(store.devices.size, 1);
  store.close();
});

test('persiste lembretes como registros independentes', () => {
  const store = openPushStore(':memory:');
  store.reminders.set('device:focus', {
    endpoint: 'endpoint',
    deviceId: 'device',
    category: 'focus',
    time: '09:00',
    enabled: true,
  });
  assert.equal(store.reminders.get('device:focus').time, '09:00');
  assert.equal([...store.reminders].length, 1);
  store.close();
});
