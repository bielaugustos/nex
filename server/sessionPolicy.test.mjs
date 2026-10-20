import test from 'node:test';
import assert from 'node:assert/strict';
import {
  cookieFromRequest, fingerprint, matchesFingerprint, originPermitted,
  sessionCookie, token,
} from './sessionPolicy.mjs';

test('gera tokens independentes e compara hashes com segurança', () => {
  const first = token();
  const second = token();
  assert.notEqual(first, second);
  assert.equal(matchesFingerprint(first, fingerprint(first)), true);
  assert.equal(matchesFingerprint(second, fingerprint(first)), false);
  assert.equal(matchesFingerprint('invalid', fingerprint(first)), false);
});

test('cookie de sessão usa HttpOnly, SameSite Strict e Secure opcional', () => {
  assert.match(sessionCookie('abc', 600, true), /HttpOnly; SameSite=Strict; Max-Age=600; Secure/);
  assert.doesNotMatch(sessionCookie('abc', 600, false), /; Secure/);
  assert.equal(
    cookieFromRequest({ headers: { cookie: 'a=b; nexo_push_session=abc; c=d' } }),
    'abc',
  );
});

test('operações de escrita exigem Origin aprovado', () => {
  assert.equal(
    originPermitted({ headers: { origin: 'https://app.example' } }, 'https://app.example'),
    true,
  );
  assert.equal(
    originPermitted({ headers: { origin: 'https://evil.example' } }, 'https://app.example'),
    false,
  );
  assert.equal(originPermitted({ headers: {} }, 'https://app.example'), false);
});
