import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

export const cookieName = 'nexo_push_session';

export function token() {
  return randomBytes(32).toString('base64url');
}

export function fingerprint(value) {
  return createHash('sha256').update(value).digest('hex');
}

export function matchesFingerprint(secret, stored) {
  if (
    typeof secret !== 'string'
    || !/^[A-Za-z0-9_-]{40,64}$/.test(secret)
    || typeof stored !== 'string'
  ) return false;
  const expected = Buffer.from(fingerprint(secret));
  const received = Buffer.from(stored);
  return expected.length === received.length && timingSafeEqual(expected, received);
}

export function sessionCookie(value, maxAge, secure) {
  return `${cookieName}=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${secure ? '; Secure' : ''}`;
}

export function cookieFromRequest(request) {
  const raw = request.headers.cookie || '';
  const match = raw
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${cookieName}=`));
  return match ? match.slice(cookieName.length + 1) : '';
}

export function originPermitted(request, allowedOrigin) {
  return request.headers.origin === allowedOrigin;
}
