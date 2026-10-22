const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function canReviewInCloud(record, userId) {
  return Boolean(userId && typeof record?.id === 'string' && UUID.test(record.id));
}

export function noteReviewDraft(record, title, body) {
  return { ...record, title: String(title), body: String(body) };
}

export function sessionReviewDraft(record, title, note, rating) {
  return { ...record, title: String(title), note: String(note), rating };
}
