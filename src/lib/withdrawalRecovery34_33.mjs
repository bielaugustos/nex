const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const KEY = (ownerId) => `nexo:withdrawal:v1:${ownerId.toLowerCase()}`;
const PHASES = new Set(['prepared', 'remote_confirmed', 'manual_review']);
const normalized = (value) => String(value).toLowerCase();

function valid(value) {
  return typeof value === 'string' && UUID.test(value);
}

function requireOwner(ownerId) {
  if (!valid(ownerId)) throw new Error('Conta inválida.');
  return normalized(ownerId);
}

function requireStorage(storage) {
  if (!storage?.getItem || !storage?.setItem) throw new Error('Storage indisponível.');
}

function parse(storage, ownerId) {
  requireStorage(storage);
  const owner = requireOwner(ownerId);
  let raw;
  try {
    raw = JSON.parse(storage.getItem(KEY(owner)) || '[]');
  } catch {
    throw new Error('Diário de retirada ilegível: revisão manual necessária.');
  }
  if (!Array.isArray(raw) || raw.length > 200) throw new Error('Diário de retirada inválido.');
  for (const row of raw) {
    if (
      !valid(row.ownerId)
      || normalized(row.ownerId) !== owner
      || !valid(row.localId)
      || !valid(row.postId)
      || !PHASES.has(row.phase)
    ) {
      throw new Error('Diário inconsistente: revisão manual necessária.');
    }
  }
  return raw;
}

function store(storage, ownerId, rows) {
  storage.setItem(KEY(ownerId), JSON.stringify(rows));
}

export function listWithdrawals34_33(storage, ownerId) {
  return parse(storage, ownerId).map((entry) => ({ ...entry }));
}

export function prepareWithdrawal34_33(storage, { ownerId, localId, postId }) {
  const owner = requireOwner(ownerId);
  if (!valid(localId) || !valid(postId)) throw new Error('Identificadores inválidos.');
  const rows = parse(storage, owner);
  const localKey = normalized(localId);
  const postKey = normalized(postId);
  const found = rows.find((entry) => entry.localId === localKey || entry.postId === postKey);
  if (found) {
    if (found.localId !== localKey || found.postId !== postKey) {
      throw new Error('Vínculo de retirada conflitante.');
    }
    return { ...found };
  }
  if (rows.length >= 200) throw new Error('Limite de pendências; revisão manual necessária.');
  const item = {
    ownerId: owner,
    localId: localKey,
    postId: postKey,
    phase: 'prepared',
    createdAt: new Date().toISOString(),
  };
  store(storage, owner, [...rows, item]);
  return { ...item };
}

export function markRemoteWithdrawn34_33(storage, {
  ownerId,
  localId,
  postId,
  remotePost,
}) {
  const owner = requireOwner(ownerId);
  const rows = parse(storage, owner);
  const item = rows.find((entry) => (
    entry.localId === normalized(localId) && entry.postId === normalized(postId)
  ));
  if (!item) throw new Error('Retirada não preparada.');
  if (
    !remotePost
    || normalized(remotePost.id || '') !== item.postId
    || normalized(remotePost.owner_id || '') !== owner
    || remotePost.visibility !== 'archived'
  ) {
    throw new Error('Supabase não confirmou o arquivamento.');
  }
  const updated = rows.map((entry) => (
    entry === item ? { ...entry, phase: 'remote_confirmed' } : entry
  ));
  store(storage, owner, updated);
  return { ...updated.find((entry) => entry.localId === item.localId) };
}

export function requestManualReview34_33(storage, {
  ownerId,
  localId,
  reason = 'unverified_remote_state',
}) {
  const owner = requireOwner(ownerId);
  const rows = parse(storage, owner);
  const localKey = normalized(localId);
  if (!rows.some((entry) => entry.localId === localKey)) {
    throw new Error('Pendência inexistente.');
  }
  store(storage, owner, rows.map((entry) => (
    entry.localId === localKey
      ? { ...entry, phase: 'manual_review', reason: String(reason).slice(0, 80) }
      : entry
  )));
}

export function completeLocalWithdrawal34_33(storage, { ownerId, localId, localAbsent }) {
  const owner = requireOwner(ownerId);
  const rows = parse(storage, owner);
  const localKey = normalized(localId);
  const item = rows.find((entry) => entry.localId === localKey);
  if (!item || item.phase !== 'remote_confirmed' || localAbsent !== true) {
    throw new Error('Não é seguro concluir a retirada.');
  }
  store(storage, owner, rows.filter((entry) => entry.localId !== localKey));
  return true;
}

export function withdrawalNextAction34_33(entry) {
  if (entry?.phase === 'remote_confirmed') return 'verify_local_then_complete';
  if (entry?.phase === 'prepared') return 'check_remote_read_only';
  return 'manual_review';
}

export async function inspectPendingWithdrawal34_33(client, entry) {
  if (
    !valid(entry?.ownerId)
    || !valid(entry?.postId)
    || !client?.auth?.getUser
    || !client?.from
  ) {
    throw new Error('Dados inválidos.');
  }
  const verify = async () => {
    const { data, error } = await client.auth.getUser();
    if (error || normalized(data?.user?.id || '') !== entry.ownerId) {
      throw new Error('Conta alterada ou não autenticada.');
    }
  };
  await verify();
  const { data, error } = await client
    .from('nexo_public_job_posts')
    .select('id,owner_id,visibility')
    .eq('id', entry.postId)
    .eq('owner_id', entry.ownerId)
    .maybeSingle();
  if (error) throw new Error(`Consulta indisponível (${error.code || 'erro'}).`);
  await verify();
  if (!data) return { status: 'unverified', next: 'manual_review' };
  if (normalized(data.owner_id) !== entry.ownerId || normalized(data.id) !== entry.postId) {
    return { status: 'unverified', next: 'manual_review' };
  }
  return data.visibility === 'archived'
    ? { status: 'archived_confirmed', next: 'confirm_local_cleanup' }
    : { status: 'still_visible', next: 'manual_review' };
}
