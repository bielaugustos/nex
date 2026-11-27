const PREFIX = '#/paginas/editor/';
const SOURCE_TABS = new Set(['Foco', 'Notas']);

export function parsePagesEditorRoute(hash = window.location.hash) {
  if (!hash.startsWith(PREFIX)) return null;
  try {
    const sourceTab = decodeURIComponent(hash.slice(PREFIX.length));
    return SOURCE_TABS.has(sourceTab) ? { sourceTab } : null;
  } catch {
    return null;
  }
}

export function openPagesEditor(sourceTab) {
  if (!SOURCE_TABS.has(sourceTab)) throw new Error('Origem inválida para abrir o editor de páginas.');
  window.history.pushState({ nexoPagesEditor: true }, '', `${PREFIX}${encodeURIComponent(sourceTab)}`);
  window.dispatchEvent(new PopStateEvent('popstate'));
}

export function closePagesEditor({ replace = false } = {}) {
  if (!replace && window.history.state?.nexoPagesEditor) {
    window.history.back();
    return;
  }
  const { pathname, search } = window.location;
  window.history.replaceState(null, '', `${pathname}${search}`);
  window.dispatchEvent(new PopStateEvent('popstate'));
}
