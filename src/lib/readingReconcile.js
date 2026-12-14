// Only explicit matching IDs are eligible; titles are not identifiers.
export function reconcileReadingLibrary(books, tasks) {
  if (!Array.isArray(books) || !Array.isArray(tasks)) return books;
  let changed = false;
  const next = books.map(book => {
    if (!book?.id || books.filter(b => b?.id === book.id).length !== 1) return book;
    const total = book.totalPages;
    if (!Number.isInteger(total) || total <= 0) return book;
    const candidates = tasks.filter(t => t?.book?.id === book.id).map(t => t.book)
      .filter(b => Number.isInteger(b.currentPage) && b.currentPage >= 0 && b.currentPage <= total && (!b.totalPages || b.totalPages === total));
    const page = Math.max(Number.isInteger(book.currentPage) ? book.currentPage : 0, ...candidates.map(b => b.currentPage));
    if (page <= (book.currentPage || 0) || page > total) return book;
    changed = true;
    return {...book, currentPage:page, progress:Math.round(page/total*100)};
  });
  return changed ? next : books;
}
