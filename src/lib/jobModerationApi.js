const ENDPOINT = '/api/push/admin/moderation/jobs';

async function request(path = '', options = {}) {
  const response = await fetch(`${ENDPOINT}${path}`, {
    ...options,
    headers: {
      Accept: 'application/json',
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers || {}),
    },
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || 'Não foi possível acessar a moderação.');
  return payload;
}

export function listPendingJobModeration(token) {
  return request('', {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export function decideJobModeration(token, { postId, decision, note }) {
  return request('', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ postId, decision, note }),
  });
}
