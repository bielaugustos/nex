// Fail-closed Supabase Auth + beta membership gate for the NEXO Web Push API.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const TIMEOUT_MS = 5000;

export function createPushGate({ url, publishableKey, fetchImpl = fetch }) {
  if (!url || !/^https:\/\//.test(url) || !publishableKey) {
    throw new Error('Supabase HTTPS e publishable key obrigatórios');
  }
  const base = url.replace(/\/$/, '');

  async function getJson(path, bearer) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const response = await fetchImpl(base + path, {
        method: 'GET',
        headers: {
          apikey: publishableKey,
          Authorization: `Bearer ${bearer}`,
          Accept: 'application/json',
        },
        signal: controller.signal,
      });
      if (!response.ok) return null;
      return await response.json();
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  return async function identify(request) {
    const match = /^Bearer\s+(.+)$/i.exec(request.headers.authorization || '');
    if (!match || match[1].length > 8192) return { status: 401, ownerId: null };

    const user = await getJson('/auth/v1/user', match[1]);
    if (!user || !UUID.test(user.id) || user.aud !== 'authenticated' || user.role !== 'authenticated') {
      return { status: 401, ownerId: null };
    }

    const rows = await getJson(
      `/rest/v1/nexo_beta_cohort?select=status&user_id=eq.${user.id}&limit=1`,
      match[1],
    );
    if (!Array.isArray(rows) || !['invited', 'active'].includes(rows[0]?.status)) {
      return { status: 403, ownerId: null };
    }
    return { status: 200, ownerId: user.id };
  };
}
