/** Captura somente alterações locais duráveis; nunca envia dados. */
import { stageOperation, transitionOperation } from './syncQueue32_4_5.mjs';

const CATEGORY = { sessions: 'sessions', 'diary-entries': 'notes' };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const index = (rows) => {
  const result = new Map();
  for (const record of Array.isArray(rows) ? rows : []) {
    if (record && typeof record === 'object' && typeof record.id === 'string' && UUID.test(record.id)) {
      result.set(record.id, record);
    }
  }
  return result;
};

const equal = (left, right) => JSON.stringify(left) === JSON.stringify(right);

export function captureLocalChanges(storage, {
  userId,
  key,
  previous,
  next,
}) {
  if (!UUID.test(userId || '') || !CATEGORY[key]) return { captured: 0, skipped: true };
  if (!Array.isArray(previous) || !Array.isArray(next)) return { captured: 0, skipped: true };

  const before = index(previous);
  const after = index(next);
  let captured = 0;

  for (const [id, record] of after) {
    if (before.has(id) && equal(before.get(id), record)) continue;
    const old = before.get(id);
    const revision = Number.isSafeInteger(old?.revision) && old.revision >= 1
      ? old.revision
      : null;
    stageOperation(storage, {
      userId,
      category: CATEGORY[key],
      recordId: id,
      operation: 'upsert',
      baseRevision: revision,
    });
    if (old && revision === null) {
      transitionOperation(
        storage,
        userId,
        CATEGORY[key],
        id,
        'needs_review',
        { reason: 'Edição sem revisão remota verificada' },
      );
    }
    captured += 1;
  }

  for (const id of before.keys()) {
    if (after.has(id)) continue;
    stageOperation(storage, {
      userId,
      category: CATEGORY[key],
      recordId: id,
      operation: 'delete',
    });
    transitionOperation(
      storage,
      userId,
      CATEGORY[key],
      id,
      'needs_review',
      { reason: 'Exclusão local; confirmar tombstone e revisão remota' },
    );
    captured += 1;
  }

  return { captured, skipped: false };
}
