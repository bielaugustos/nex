#!/usr/bin/env node
// Operator-only CLI. Run only on a trusted server or CI secret store.
const [command, postId, decision, reason] = process.argv.slice(2);
const url = process.env.NEXO_SUPABASE_URL;
const key = process.env.NEXO_SUPABASE_SERVICE_ROLE_KEY;
const UUID = /^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const reasons = ['policy_ok', 'spam', 'misleading', 'unsafe_link', 'duplicate', 'other'];
const fail = (message) => {
  console.error(message);
  process.exit(2);
};

if (!['list', 'decide'].includes(command)) {
  fail('Usage: list | decide <post-uuid> <approved|rejected> <reason-code>');
}
if (!url || !/^https:\/\//.test(url) || !key) {
  fail('Missing server-only Supabase URL or service-role key');
}
if (command === 'decide' && (
  !UUID.test(postId || '')
  || !['approved', 'rejected'].includes(decision)
  || !reasons.includes(reason)
)) {
  fail('Invalid post ID, decision or reason');
}

const base = url.replace(/\/$/, '');
const headers = {
  apikey: key,
  Authorization: `Bearer ${key}`,
  'Content-Type': 'application/json',
};
const target = command === 'list'
  ? `${base}/rest/v1/nexo_public_job_posts?select=id,title,company_name,created_at,moderation_status&moderation_status=eq.pending&order=created_at.asc&limit=25`
  : `${base}/rest/v1/rpc/nexo_review_job_33_9`;

try {
  const response = await fetch(target, {
    method: command === 'list' ? 'GET' : 'POST',
    headers,
    signal: AbortSignal.timeout(10000),
    ...(command === 'decide'
      ? { body: JSON.stringify({ p_id: postId, p_decision: decision, p_reason: reason }) }
      : {}),
  });
  if (!response.ok) fail(`Supabase error HTTP ${response.status}`);
  const payload = await response.json();
  if (command === 'list') console.log(JSON.stringify(payload, null, 2));
  else console.log(payload === true
    ? 'Decision applied and audited'
    : 'No pending draft matched (nothing changed)');
} catch {
  fail('Supabase unavailable or invalid response (no secret printed)');
}
