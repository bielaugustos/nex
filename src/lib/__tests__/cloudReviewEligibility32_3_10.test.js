import { describe, expect, it } from 'vitest';
import { canReviewInCloud, noteReviewDraft, sessionReviewDraft } from '../cloudReviewEligibility32_3_10.js';

const id = '2ffb8dfc-582c-44ad-a56d-8f429b3dc18a';

describe('32.3.10 contextual review', () => {
  it('requires a logged-in user and stable UUID', () => {
    expect(canReviewInCloud({ id }, 'user-a')).toBe(true);
    expect(canReviewInCloud({ id }, null)).toBe(false);
    expect(canReviewInCloud({ id: 'legacy-123' }, 'user-a')).toBe(false);
  });

  it('preserves existing local note metadata in a draft copy', () => {
    const old = { id, createdAt: 7, body: 'old', title: 'A' };
    const result = noteReviewDraft(old, 'B', 'new');
    expect(result).toEqual({ id, createdAt: 7, body: 'new', title: 'B' });
    expect(old.body).toBe('old');
  });

  it('retains session properties not being edited', () => {
    const result = sessionReviewDraft({ id, minutes: 25 }, 'T', 'N', 4);
    expect(result).toMatchObject({ id, minutes: 25, title: 'T', note: 'N', rating: 4 });
  });
});
