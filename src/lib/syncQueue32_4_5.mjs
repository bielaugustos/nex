/** Fila local persistente e isolada por conta. Não executa mutações remotas. */
const PREFIX = 'nexo:sync:v2:operations:';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const STATES = new Set(['pending', 'awaiting_connection', 'conflict', 'confirmed', 'needs_review']);
const CATEGORIES = new Set(['notes', 'sessions']);
const LIMIT = 500;

export function queueKey(userId) {
  if (!UUID.test(userId || '')) throw new Error('Conta inválida');
  return PREFIX + userId.toLowerCase();
}

export function readOperations(storage, userId) {
  const raw = storage.getItem(queueKey(userId));
  if (!raw) return [];

  let rows;
  try {
    rows = JSON.parse(raw);
  } catch {
    throw new Error('Fila local corrompida; faça backup antes de continuar.');
  }

  const owner = userId.toLowerCase();
  const valid = Array.isArray(rows)
    && rows.length <= LIMIT
    && rows.every((row) => (
      row?.ownerId === owner
      && CATEGORIES.has(row.category)
      && STATES.has(row.status)
      && typeof row.recordId === 'string'
      && row.recordId.length > 0
      && ['upsert', 'delete'].includes(row.operation)
    ));
  if (!valid) throw new Error('Fila inválida; envio bloqueado.');
  return rows;
}

function write(storage, userId, rows) {
  if (rows.length > LIMIT) throw new Error('Limite de 500 operações atingido.');
  storage.setItem(queueKey(userId), JSON.stringify(rows));
  return rows;
}

export function stageOperation(
  storage,
  {
    userId,
    category,
    recordId,
    operation = 'upsert',
    baseRevision = null,
  },
) {
  if (
    !CATEGORIES.has(category)
    || typeof recordId !== 'string'
    || !recordId
    || recordId.length > 180
    || !['upsert', 'delete'].includes(operation)
  ) {
    throw new Error('Operação inválida.');
  }
  if (baseRevision !== null && (!Number.isSafeInteger(baseRevision) || baseRevision < 1)) {
    throw new Error('Revisão inválida.');
  }

  const rows = readOperations(storage, userId);
  const ownerId = userId.toLowerCase();
  const operationKey = `${category}:${recordId}`;
  const previous = rows.find((row) => `${row.category}:${row.recordId}` === operationKey);
  const previousUpdatedAt = previous ? Date.parse(previous.updatedAt) : Number.NaN;
  const now = Date.now();
  const updatedAt = new Date(
    Number.isFinite(previousUpdatedAt) ? Math.max(now, previousUpdatedAt + 1) : now,
  ).toISOString();
  const row = {
    ownerId,
    category,
    recordId,
    operation,
    baseRevision: previous?.baseRevision ?? baseRevision,
    status: 'pending',
    createdAt: previous?.createdAt ?? new Date().toISOString(),
    updatedAt,
    reason: null,
  };
  const next = rows.filter((item) => `${item.category}:${item.recordId}` !== operationKey);
  return write(storage, userId, [...next, row]).at(-1);
}

export function transitionOperation(
  storage,
  userId,
  category,
  recordId,
  status,
  { reason = null, remoteConfirmed = false } = {},
) {
  if (!STATES.has(status) || !CATEGORIES.has(category)) throw new Error('Estado inválido.');
  if (status === 'confirmed' && !remoteConfirmed) {
    throw new Error('Confirmação exige resultado remoto verificado.');
  }

  const rows = readOperations(storage, userId);
  const index = rows.findIndex((row) => row.category === category && row.recordId === recordId);
  if (index < 0) throw new Error('Operação desconhecida.');
  if (rows[index].status === 'confirmed') throw new Error('Operação já confirmada.');
  if (reason !== null && (typeof reason !== 'string' || reason.length > 160)) {
    throw new Error('Motivo inválido.');
  }

  rows[index] = {
    ...rows[index],
    status,
    reason,
    updatedAt: new Date().toISOString(),
  };
  write(storage, userId, rows);
  return rows[index];
}

export function summarizeOperations(rows) {
  return Object.fromEntries(
    [...STATES].map((status) => [status, rows.filter((row) => row.status === status).length]),
  );
}
