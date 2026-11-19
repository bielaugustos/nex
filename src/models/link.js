const newId = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`;

export const REMINDERS = ['hoje', 'amanha', 'proximo-foco'];
export const COLLECTION_COLORS = ['#f97316', '#ef4444', '#8b5cf6', '#ec4899', '#eab308', '#06b6d4', '#22c55e', '#3b82f6', '#6366f1'];
export const COLLECTION_ICONS = ['target', 'book', 'brain', 'coffee', 'code', 'compass', 'barbell', 'bulb', 'sketch'];
export const SORTS = ['recentes', 'nome', 'abertos'];
export const DEFAULT_SETTINGS = {
  sort: 'recentes', clipboard: true, focusLock: false, showArchived: false,
};
const TRASH_DAYS = 30;

export function normalizeUrl(input) {
  const raw = String(input ?? '').trim();
  if (!raw || /\s/.test(raw)) throw new Error('Informe um link válido');
  const candidate = /^[a-z][a-z0-9+.-]*:\/\//i.test(raw) ? raw : `https://${raw}`;
  let url;
  try {
    url = new URL(candidate);
  } catch {
    throw new Error('Informe um link válido');
  }
  if (!['http:', 'https:'].includes(url.protocol) || !url.hostname) {
    throw new Error('Informe um link válido');
  }
  [...url.searchParams.keys()]
    .filter((key) => /^utm_/i.test(key))
    .forEach((key) => url.searchParams.delete(key));
  url.hash = '';
  return url.href.replace(/\/(?=$|\?)/, '');
}

export function extractUrl(...texts) {
  for (const text of texts) {
    const match = String(text ?? '').match(/https?:\/\/[^\s]+/i);
    if (match) return match[0];
  }
  return '';
}

export function linkDomain(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

export function parseTags(input) {
  const list = Array.isArray(input) ? input : String(input ?? '').split(/[\s,]+/);
  const tags = list
    .map((tag) => String(tag).trim().replace(/^#+/, '').toLocaleLowerCase('pt-BR'))
    .filter(Boolean);
  return [...new Set(tags)].slice(0, 10);
}

const dayKey = (date) => {
  const pad = (value) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

function remindOnFor(remindAt, now) {
  if (remindAt === 'hoje') return dayKey(now);
  if (remindAt === 'amanha') return dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1));
  return null;
}

export function createLink({
  url, title = '', collectionId = null, tags = [], note = '', remindAt = null, id, createdAt,
} = {}) {
  const href = normalizeUrl(url);
  const domain = linkDomain(href);
  const reminder = REMINDERS.includes(remindAt) ? remindAt : null;
  return {
    id: id ?? newId(),
    url: href,
    title: String(title).trim() || domain,
    domain,
    collectionId: collectionId || null,
    seen: false,
    favorite: false,
    tags: parseTags(tags),
    note: String(note).trim().slice(0, 500),
    remindAt: reminder,
    remindOn: remindOnFor(reminder, new Date()),
    openCount: 0,
    createdAt: createdAt ?? new Date().toISOString(),
  };
}

export function addLink(links, data) {
  const link = createLink(data);
  const existing = links.find((item) => item.url === link.url && !item.deletedAt);
  if (existing) throw Object.assign(new Error('Este link já foi salvo'), { existing });
  return [link, ...links.filter((item) => item.url !== link.url)];
}

export function updateLinks(links, ids, changes) {
  const set = new Set(ids);
  return links.map((link) => (set.has(link.id) ? { ...link, ...changes } : link));
}

export function addTags(links, ids, tags) {
  const set = new Set(ids);
  const extra = parseTags(tags);
  return links.map((link) => (set.has(link.id)
    ? { ...link, tags: parseTags([...(link.tags ?? []), ...extra]) }
    : link));
}

export function moveLink(links, id, collectionId) {
  return links.map((link) => (link.id === id
    ? { ...link, collectionId: collectionId || null, seen: true }
    : link));
}

export function moveLinks(links, ids, collectionId) {
  const set = new Set(ids);
  return links.map((link) => (set.has(link.id)
    ? { ...link, collectionId: collectionId || null, seen: true }
    : link));
}

export function markSeen(links, id, now = new Date()) {
  return links.map((link) => (link.id === id
    ? {
      ...link, seen: true, remindAt: null, remindOn: null,
      openCount: (link.openCount ?? 0) + 1, openedAt: now.toISOString(),
    }
    : link));
}

export function toggleFavorite(links, id) {
  return links.map((link) => (link.id === id ? { ...link, favorite: !link.favorite } : link));
}

export function trashLinks(links, ids, now = new Date()) {
  return updateLinks(links, ids, { deletedAt: now.toISOString() });
}

export function restoreLinks(links, ids) {
  return links.map((link) => {
    if (!ids.includes(link.id)) return link;
    const { deletedAt, ...rest } = link;
    return rest;
  });
}

export function purgeTrash(links, now = Date.now()) {
  const limit = TRASH_DAYS * 86400000;
  return links.filter((link) => !link.deletedAt || now - new Date(link.deletedAt).getTime() < limit);
}

export function createCollection({
  name, icon = 'target', color = COLLECTION_COLORS[0], parentId = null, goal = '', id,
} = {}) {
  const clean = String(name ?? '').trim();
  if (!clean) throw new Error('Informe um nome para a coleção');
  if (clean.length > 40) throw new Error('Nome da coleção muito longo (máx. 40)');
  return {
    id: id ?? newId(),
    name: clean,
    icon: COLLECTION_ICONS.includes(icon) ? icon : 'target',
    color: COLLECTION_COLORS.includes(color) ? color : COLLECTION_COLORS[0],
    parentId: parentId || null,
    goal: String(goal || ''),
    archived: false,
  };
}

const sameName = (a, b) => a.toLocaleLowerCase('pt-BR') === b.toLocaleLowerCase('pt-BR');

export function addCollection(collections, data) {
  const collection = createCollection(data);
  if (collection.parentId) {
    const parent = collections.find((item) => item.id === collection.parentId);
    if (!parent) throw new Error('Coleção principal não encontrada');
    if (parent.parentId) throw new Error('Só é permitido um nível de subpasta');
  }
  if (collections.some((item) => (item.parentId || null) === collection.parentId
    && sameName(item.name, collection.name))) {
    throw new Error('Já existe uma coleção com esse nome');
  }
  return [...collections, collection];
}

export function renameCollection(collections, id, name) {
  const clean = createCollection({ name }).name;
  const target = collections.find((item) => item.id === id);
  if (collections.some((item) => item.id !== id
    && (item.parentId || null) === (target?.parentId || null) && sameName(item.name, clean))) {
    throw new Error('Já existe uma coleção com esse nome');
  }
  return collections.map((item) => (item.id === id ? { ...item, name: clean } : item));
}

export function updateCollection(collections, id, changes) {
  const safe = {};
  if (COLLECTION_COLORS.includes(changes.color)) safe.color = changes.color;
  if (COLLECTION_ICONS.includes(changes.icon)) safe.icon = changes.icon;
  if (typeof changes.goal === 'string') safe.goal = changes.goal;
  if (typeof changes.archived === 'boolean') safe.archived = changes.archived;
  return collections.map((item) => (item.id === id ? { ...item, ...safe } : item));
}

export function removeCollection(collections, links, id) {
  const removed = new Set([id, ...collections.filter((item) => item.parentId === id).map((item) => item.id)]);
  return {
    collections: collections.filter((item) => !removed.has(item.id)),
    links: links.map((link) => (removed.has(link.collectionId) ? { ...link, collectionId: null } : link)),
  };
}

export function collectionLabel(collections, collection) {
  const parent = collections.find((item) => item.id === collection.parentId);
  return parent ? `${parent.name} / ${collection.name}` : collection.name;
}

export function collectionStats(links, collectionId) {
  const items = links.filter((link) => !link.deletedAt && (link.collectionId || null) === (collectionId || null));
  return { total: items.length, fresh: items.filter((link) => !link.seen).length };
}

export function filterLinks(links, filter) {
  if (filter === 'nao-lidos') return links.filter((link) => !link.seen);
  if (filter === 'favoritos') return links.filter((link) => link.favorite);
  return links;
}

export function sortLinks(links, sort) {
  const list = [...links];
  if (sort === 'nome') return list.sort((a, b) => a.title.localeCompare(b.title, 'pt-BR'));
  if (sort === 'abertos') return list.sort((a, b) => (b.openCount ?? 0) - (a.openCount ?? 0));
  return list.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
}

export function searchLinks(links, query) {
  const term = String(query ?? '').trim().toLocaleLowerCase('pt-BR');
  if (!term) return links;
  return links.filter((link) => `${link.title} ${link.domain} ${link.url} ${link.note ?? ''} ${(link.tags ?? []).join(' ')}`
    .toLocaleLowerCase('pt-BR').includes(term));
}

export function relativeTime(iso, now = Date.now()) {
  const minutes = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60000));
  if (Number.isNaN(minutes)) return '';
  if (minutes < 60) return 'agora';
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `há ${hours}h`;
  const days = Math.floor(hours / 24);
  return days === 1 ? 'ontem' : `há ${days} dias`;
}

export function triageQueue(links, deferredIds = []) {
  const rank = (link) => deferredIds.indexOf(link.id);
  return links.filter((link) => !link.collectionId && !link.deletedAt)
    .sort((a, b) => rank(a) - rank(b));
}

export function dueReminders(links, collections, goal, now = new Date()) {
  const today = dayKey(now);
  return links.filter((link) => {
    if (link.deletedAt || link.seen || !link.remindAt) return false;
    if (link.remindAt === 'proximo-foco') {
      const linkGoal = collections.find((item) => item.id === link.collectionId)?.goal;
      return !linkGoal || linkGoal === goal;
    }
    return Boolean(link.remindOn) && link.remindOn <= today;
  });
}

export function goalLinks(links, collections, goal) {
  const ids = new Set(collections.filter((item) => item.goal === goal && !item.archived).map((item) => item.id));
  return links.filter((link) => !link.deletedAt && ids.has(link.collectionId));
}

export function isBlockedDuringFocus(link, collections, goal, settings) {
  if (!settings?.focusLock || !goal) return false;
  const linkGoal = collections.find((item) => item.id === link.collectionId)?.goal;
  return linkGoal !== goal;
}

const csvCell = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`;

export function linksToCsv(links, collections) {
  const header = ['titulo', 'url', 'colecao', 'etiquetas', 'nota', 'favorito', 'criado_em'];
  const rows = links.filter((link) => !link.deletedAt).map((link) => [
    link.title, link.url,
    collections.find((item) => item.id === link.collectionId)?.name ?? '',
    (link.tags ?? []).join(' '), link.note ?? '', link.favorite ? 'sim' : 'não', link.createdAt,
  ]);
  return [header, ...rows].map((row) => row.map(csvCell).join(',')).join('\n');
}
