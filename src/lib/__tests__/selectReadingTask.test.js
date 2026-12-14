import { describe, it, expect } from 'vitest';
import { selectReadingTask } from '../selectReadingTask.js';
describe('reading task selection', () => {
  const book = { title: 'Livro fictício' };
  it('keeps an unfinished linked book across days and serialized reload', () => {
    const items = [{ id: 'a', date: '2026-12-14', book, completed: false }];
    expect(selectReadingTask(JSON.parse(JSON.stringify(items)), '2026-12-15').id).toBe('a');
  });
  it('prefers today and ignores future or completed fallback tasks', () => {
    const old = { id: 'a', date: '2026-12-14', book, completed: true };
    const future = { id: 'b', date: '2026-12-16', book };
    expect(selectReadingTask([old,future], '2026-12-15')).toBeNull();
    expect(selectReadingTask([old,future], '2026-12-16')).toBe(future);
  });
});
