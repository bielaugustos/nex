const DEFAULT_HEADER_COLOR = '#09090b';

export function createTextPage({
  id = `page-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  title = 'Sem título',
  content = '',
  now = Date.now(),
} = {}) {
  return {
    id,
    title: String(title).trim() || 'Sem título',
    content: String(content),
    noteBlockStyles: [],
    tags: [],
    attachments: [],
    headerColor: DEFAULT_HEADER_COLOR,
    titleIcon: '',
    createdAt: now,
    updatedAt: now,
  };
}

export function validateTextPages(value) {
  if (!Array.isArray(value)) throw new Error('A lista de páginas está em um formato inválido.');
  const ids = new Set();
  for (const page of value) {
    if (!page || typeof page !== 'object' || Array.isArray(page)
      || typeof page.id !== 'string' || !page.id.trim()
      || typeof page.title !== 'string' || typeof page.content !== 'string'
      || (page.noteBlockStyles !== undefined && !Array.isArray(page.noteBlockStyles))
      || (page.tags !== undefined && !Array.isArray(page.tags))
      || (page.attachments !== undefined && !Array.isArray(page.attachments))
      || (page.headerColor !== undefined && typeof page.headerColor !== 'string')
      || (page.titleIcon !== undefined && typeof page.titleIcon !== 'string')) {
      throw new Error('Uma página local contém dados inválidos. Os dados não foram alterados.');
    }
    if (ids.has(page.id)) throw new Error('Há páginas com identificadores repetidos. Os dados não foram alterados.');
    ids.add(page.id);
  }
  return value;
}

function normalizeSearchText(value) {
  return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR');
}

export function searchTextPages(pages, query) {
  const needle = normalizeSearchText(query).trim();
  if (!needle) return pages;
  return pages.filter((page) => normalizeSearchText(`${page.title} ${page.content}`).includes(needle));
}

export function tasksWithNotes(tasks) {
  if (!Array.isArray(tasks)) return [];
  return tasks.filter((task) => (
    task && typeof task === 'object' && !Array.isArray(task)
    && task.id !== undefined && task.id !== null && String(task.id).trim()
    && typeof task.notes === 'string' && task.notes.trim()
  ));
}

export function searchTaskNotes(tasks, query) {
  const linkedTasks = tasksWithNotes(tasks);
  const needle = normalizeSearchText(query).trim();
  if (!needle) return linkedTasks;
  return linkedTasks.filter((task) => normalizeSearchText(`${task.title || ''} ${task.notes}`).includes(needle));
}

export function markdownFilename(title) {
  const slug = normalizeSearchText(title)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 64);
  return `${slug || 'pagina'}.md`;
}
