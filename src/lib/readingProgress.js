export function extractReadingProgress(value) {
  const text = String(value || '');
  const chapter = text.match(/capítulo\s+\d+/i)?.[0] || '';
  const pageMatch = text.match(/(?:páginas?|paginas?|p\.)\s*(\d+)(?:(\s+de\s+|\s*[–-]\s*)(\d+))?/i);
  const isTotalFormat = /\bde\b/i.test(pageMatch?.[2] || '');

  return {
    chapter,
    pageStart: pageMatch ? Number(pageMatch[1]) : null,
    pageEnd: pageMatch
      ? (isTotalFormat ? Number(pageMatch[1]) : Number(pageMatch[3] || pageMatch[1]))
      : null,
    pageTotal: pageMatch && isTotalFormat ? Number(pageMatch[3]) : null,
  };
}

export function applyReadingProgress(book, progress) {
  if (!book || (!progress?.chapter && progress?.pageEnd == null)) return book;

  const currentTotalPages = Math.max(0, Math.round(Number(book.totalPages) || 0));
  const totalPages = currentTotalPages || Math.max(0, Math.round(Number(progress.pageTotal) || 0));
  const currentPage = progress.pageEnd == null
    ? Number(book.currentPage) || 0
    : Math.min(totalPages || Number.MAX_SAFE_INTEGER, Math.max(0, progress.pageEnd));
  const nextBook = {
    ...book,
    ...(progress.chapter ? { currentChapter: progress.chapter } : {}),
    ...(progress.pageEnd != null ? { currentPage } : {}),
    ...(totalPages > 0 ? { totalPages } : {}),
    ...(progress.pageEnd != null && totalPages > 0 ? {
      progress: Math.min(100, Math.max(0, Math.round((currentPage / totalPages) * 100))),
    } : {}),
    lastReadAt: Date.now(),
  };

  return nextBook;
}
