const PREFIX = '#/notas/editor/';

export function parseNoteRoute(hash = window.location.hash) {
  if (!hash.startsWith(PREFIX)) return null;
  try {
    return decodeURIComponent(hash.slice(PREFIX.length)) || null;
  } catch {
    return null;
  }
}

export function openNoteEditor(id) {
  window.history.pushState({ nexoNoteEditor: true }, '', `${PREFIX}${encodeURIComponent(id)}`);
  window.dispatchEvent(new PopStateEvent('popstate'));
}

export function closeNoteEditor() {
  if (window.history.state?.nexoNoteEditor) {
    window.history.back();
    return;
  }
  const { pathname, search } = window.location;
  window.history.replaceState(null, '', `${pathname}${search}`);
  window.dispatchEvent(new PopStateEvent('popstate'));
}
