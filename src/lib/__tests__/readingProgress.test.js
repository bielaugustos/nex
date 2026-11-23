import { describe, expect, it } from 'vitest';
import { applyReadingProgress, extractReadingProgress } from '../readingProgress.js';

describe('reading progress', () => {
  it('extracts a random page and a chapter from a session title', () => {
    expect(extractReadingProgress('capítulo 3 · página 135')).toMatchObject({
      chapter: 'capítulo 3',
      pageStart: 135,
      pageEnd: 135,
    });
  });

  it('uses the saved session page as the book progress source', () => {
    expect(applyReadingProgress(
      { currentPage: 0, totalPages: 300, progress: 0 },
      extractReadingProgress('página 135 de 300'),
    )).toMatchObject({
      currentPage: 135,
      totalPages: 300,
      progress: 45,
    });
  });
});
