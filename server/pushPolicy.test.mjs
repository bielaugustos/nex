import test from 'node:test';
import assert from 'node:assert/strict';
import {
  allowedToSend, normalizePrefs, quietNow, validSubscription,
} from './pushPolicy.mjs';

const at = new Date('2026-10-20T02:30:00Z');

test('nega por padrão para evitar push acidental', () => {
  assert.equal(allowedToSend({}, 'focus', at), false);
});

test('aplica categoria e silêncio usando o fuso configurado', () => {
  const preferences = {
    categories: { focus: true },
    quietEnabled: true,
    quietStart: '22:00',
    quietEnd: '07:00',
    timezone: 'America/Sao_Paulo',
  };
  assert.equal(quietNow(preferences, at), true);
  assert.equal(allowedToSend(preferences, 'focus', at), false);
  assert.equal(allowedToSend({ ...preferences, quietEnabled: false }, 'focus', at), true);
  assert.equal(allowedToSend({ ...preferences, quietEnabled: false }, 'career', at), false);
});

test('rejeita endpoint e chaves de inscrição inválidos', () => {
  const keys = { p256dh: 'x'.repeat(33), auth: 'a'.repeat(20) };
  assert.equal(validSubscription({ endpoint: 'http://example.com', keys }), false);
  assert.equal(validSubscription({ endpoint: 'https://push.example.com/test', keys }), true);
});

test('usa UTC quando o fuso não é suportado', () => {
  assert.equal(normalizePrefs({ timezone: 'Bad/Timezone' }).timezone, 'UTC');
});
