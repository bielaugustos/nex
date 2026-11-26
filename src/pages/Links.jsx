import React from 'react';
import {
  Archive, ArrowRight, BookOpen, Briefcase, CaretRight, ClipboardText, Code,
  DotsThreeVertical, Folder, Info, FolderPlus, Gear, GraduationCap, GridFour, ListBullets,
  MagnifyingGlass, PencilSimple, Plus, Star, Trash, X, Barbell, Brain, Coffee, Compass,
  Lightbulb, SketchLogo, Target,
} from '@phosphor-icons/react';
import { HugeiconsIcon } from '@hugeicons/react';
import { StarIcon as RatingStarIcon } from '@hugeicons/core-free-icons';
import '../styles/links.css';
import Modal from '../components/Modal.jsx';
import LinkRow from '../components/LinkRow.jsx';
import LinkSaveSheet from '../components/LinkSaveSheet.jsx';
import LinksSettings from '../components/LinksSettings.jsx';
import { useStored } from '../hooks/useStored';
import { useNexo } from '../store/NexoContext.jsx';
import {
  COLLECTION_COLORS, COLLECTION_ICONS, DEFAULT_SETTINGS, addCollection, addLink, addTags,
  collectionLabel, collectionStats, extractUrl, filterLinks, isBlockedDuringFocus, markSeen,
  moveLink, moveLinks, normalizeUrl, parseTags, purgeTrash, removeCollection, renameCollection,
  restoreLinks, searchLinks, sortLinks, toggleFavorite, trashLinks, triageQueue, updateCollection,
} from '../models/link.js';

const FILTERS = [['todos', 'todos'], ['favoritos', 'favoritos']];
const ICONS = {
  folder: Folder, briefcase: Briefcase, graduation: GraduationCap, book: BookOpen, code: Code, star: Star,
  target: Target, brain: Brain, coffee: Coffee, compass: Compass, barbell: Barbell, bulb: Lightbulb, sketch: SketchLogo,
};
const GOALS = ['Fundação', 'Escrita', 'Estudo', 'Programação'];

export default function Links({
  onNotice, shareDraft = '', onShareConsumed, linksSettingsBackRequest = 0, onLinksSettingsChange,
  linksInboxBackRequest = 0, onLinksInboxChange,
  linksCollectionBackRequest = 0, onLinksCollectionChange,
}) {
  const { focusTimer } = useNexo();
  const [links, setLinks] = useStored('links', []);
  const [collections, setCollections] = useStored('link-collections', []);
  const [layout, setLayout] = useStored('links-layout', 'grade');
  const [storedSettings, setStoredSettings] = useStored('links-settings', {});
  const [customGoals] = useStored('focus-goals', []);
  const [view, setView] = React.useState('home');
  const [draft, setDraft] = React.useState('');
  const [clip, setClip] = React.useState('');
  const [query, setQuery] = React.useState('');
  const [searching, setSearching] = React.useState(false);
  const [filter, setFilter] = React.useState('todos');
  const [newName, setNewName] = React.useState(null);
  const [subName, setSubName] = React.useState(null);
  const [menuOpen, setMenuOpen] = React.useState(false);
  const [renaming, setRenaming] = React.useState(null);
  const [sheet, setSheet] = React.useState(null);
  const [deferred, setDeferred] = React.useState([]);
  const [selected, setSelected] = React.useState(null);
  const [bulkTags, setBulkTags] = React.useState('');
  const newCollectionFormRef = React.useRef(null);
  const [onboardingSeen, setOnboardingSeen] = useStored('links-onboarding-seen', false);
  const [onboardingOpen, setOnboardingOpen] = React.useState(false);
  const notify = (message) => onNotice?.(message);
  const closeOnboarding = () => { setOnboardingSeen(true); setOnboardingOpen(false); };

  const settings = { ...DEFAULT_SETTINGS, ...(storedSettings && typeof storedSettings === 'object' ? storedSettings : {}) };
  const allLinks = Array.isArray(links) ? links.filter((item) => item && item.url) : [];
  const visible = allLinks.filter((item) => !item.deletedAt);
  const trash = allLinks.filter((item) => item.deletedAt);
  const allCollections = Array.isArray(collections) ? collections : [];
  const currentCollection = allCollections.find((item) => item.id === view);
  const inbox = collectionStats(allLinks, null);
  const nameOf = (id) => allCollections.find((item) => item.id === id)?.name ?? 'sem pasta';
  const goalNames = [...new Set([...GOALS, ...(Array.isArray(customGoals) ? customGoals.map((item) => item?.name).filter(Boolean) : [])])];
  const selecting = selected !== null;

  React.useEffect(() => {
    setLinks((current) => {
      const list = Array.isArray(current) ? current : [];
      const purged = purgeTrash(list);
      return purged.length === list.length ? current : purged;
    });
  }, []);

  // Remove a pasta "sistema" que era criada automaticamente; os links voltam para a caixa.
  React.useEffect(() => {
    const isSystem = (item) => !item.parentId && item.name?.toLocaleLowerCase('pt-BR') === 'sistema' && item.icon === 'code';
    const system = allCollections.filter(isSystem);
    if (system.length === 0) return;
    let nextCollections = allCollections;
    let nextLinks = allLinks;
    system.forEach((item) => {
      const result = removeCollection(nextCollections, nextLinks, item.id);
      nextCollections = result.collections;
      nextLinks = result.links;
    });
    setCollections(nextCollections);
    setLinks(nextLinks);
  }, []);

  React.useEffect(() => {
    onLinksSettingsChange?.(view === 'settings');
  }, [view, onLinksSettingsChange]);

  React.useEffect(() => {
    if (linksSettingsBackRequest > 0 && view === 'settings') setView('home');
  }, [linksSettingsBackRequest]);

  React.useEffect(() => {
    onLinksInboxChange?.(view === 'inbox');
  }, [view, onLinksInboxChange]);

  React.useEffect(() => {
    if (linksInboxBackRequest > 0 && view === 'inbox') setView('home');
  }, [linksInboxBackRequest]);

  React.useEffect(() => {
    onLinksCollectionChange?.(view !== 'home' && view !== 'inbox' && view !== 'settings');
  }, [view, onLinksCollectionChange]);

  React.useEffect(() => {
    if (linksCollectionBackRequest > 0 && currentCollection) {
      setView(currentCollection.parentId || 'home');
    }
  }, [linksCollectionBackRequest]);

  React.useEffect(() => {
    if (view !== 'inbox' || newName === null) return undefined;
    const handlePointerDown = (event) => {
      if (!newCollectionFormRef.current?.contains(event.target)) setNewName(null);
    };
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [newName, view]);

  React.useEffect(() => {
    if (!shareDraft) return;
    const url = extractUrl(shareDraft) || shareDraft;
    setView('home');
    setSheet({
      url, collectionId: '', tags: '', note: '', remindAt: null, duplicate: null,
    });
    onShareConsumed?.();
  }, [shareDraft]);

  const attempt = (action) => {
    try {
      action();
    } catch (error) {
      notify(error.message);
    }
  };

  const saveLink = (data) => {
    try {
      setLinks(addLink(allLinks, data));
      notify({ variant: 'reminder', title: 'link salvo' });
      return true;
    } catch (error) {
      if (error.existing) {
        setSheet((current) => (current ? { ...current, duplicate: error.existing } : current));
        notify(`Já salvo em ${nameOf(error.existing.collectionId)}`);
      } else {
        notify(error.message === 'Informe um link válido'
          ? { variant: 'reminder', title: error.message }
          : error.message);
      }
      return false;
    }
  };

  const quickSave = (url) => {
    if (saveLink({ url, collectionId: currentCollection?.id ?? null })) {
      setDraft('');
      setClip('');
    }
  };

  const readClipboard = async () => {
    try {
      return (await navigator.clipboard.readText()).trim();
    } catch {
      return '';
    }
  };

  const paste = async () => {
    const text = await readClipboard();
    if (!text) notify('Não foi possível ler a área de transferência');
    else quickSave(text);
  };

  const detectClipboard = async () => {
    if (!settings.clipboard || draft) return;
    const text = await readClipboard();
    try {
      const href = normalizeUrl(text);
      setClip(allLinks.some((item) => item.url === href && !item.deletedAt) ? '' : text);
    } catch {
      setClip('');
    }
  };

  const openSheet = (url = draft) => setSheet({
    url,
    collectionId: currentCollection?.id ?? '',
    tags: '',
    note: '',
    remindAt: null,
    duplicate: null,
  });
  const patchSheet = (changes) => setSheet((current) => ({ ...current, ...changes, duplicate: null }));

  const submitSheet = (event) => {
    event.preventDefault();
    if (saveLink({
      url: sheet.url,
      collectionId: sheet.collectionId || null,
      tags: parseTags(sheet.tags),
      note: sheet.note,
      remindAt: sheet.remindAt,
    })) {
      setSheet(null);
      setDraft('');
      setClip('');
    }
  };

  const moveDuplicate = () => {
    const target = sheet.collectionId || null;
    setLinks((current) => moveLink(current, sheet.duplicate.id, target));
    notify(`Link movido para ${nameOf(target)}`);
    setSheet(null);
    setDraft('');
  };

  const createFolder = (event, parentId = null) => {
    event.preventDefault();
    const name = parentId ? subName : newName;
    attempt(() => {
      setCollections(addCollection(allCollections, { name, parentId }));
      if (parentId) setSubName(null);
      else setNewName(null);
    });
  };

  const rename = (event) => {
    event.preventDefault();
    attempt(() => {
      setCollections(renameCollection(allCollections, view, renaming));
      setRenaming(null);
    });
  };

  const patchCollection = (changes) => setCollections((previous) => (
    updateCollection(Array.isArray(previous) ? previous : [], view, changes)
  ));
  const open = (id) => setLinks((current) => markSeen(current, id));
  const move = (id, collectionId) => setLinks((current) => moveLink(current, id, collectionId));
  const trashOne = (id) => {
    setLinks((current) => trashLinks(current, [id]));
    notify({ variant: 'reminder', title: 'movido para a lixeira (30 dias)' });
  };
  const favorite = (id) => setLinks((current) => toggleFavorite(current, id));

  const handleOpen = (event, link) => {
    const goal = focusTimer?.running ? focusTimer.selection?.category : '';
    if (goal && isBlockedDuringFocus(link, allCollections, goal, settings)) {
      event.preventDefault();
      notify(`Em foco (${goal}): só links da coleção da atividade`);
      return;
    }
    open(link.id);
  };

  const deleteCollection = (id) => {
    if (!window.confirm('Excluir esta coleção e suas subpastas? Os links voltam para a caixa.')) return;
    const result = removeCollection(allCollections, allLinks, id);
    setCollections(result.collections);
    setLinks(result.links);
    goto(currentCollection?.parentId || 'home');
    notify({ variant: 'reminder', title: 'coleção removida; links voltaram para a caixa' });
  };

  const goto = (next) => {
    setView(next);
    setMenuOpen(false);
    setRenaming(null);
    setFilter('todos');
    setSearching(false);
    setQuery('');
    setSelected(null);
    setSubName(null);
  };

  const toggleSelect = (id) => setSelected((current) => {
    const list = current ?? [];
    return list.includes(id) ? list.filter((item) => item !== id) : [...list, id];
  });
  const startSelect = (id) => setSelected((current) => (current ?? []).concat(current?.includes(id) ? [] : [id]));
  const bulkMove = (collectionId) => {
    setLinks((current) => moveLinks(current, selected, collectionId));
    notify(`${selected.length} link(s) movido(s)`);
    setSelected(null);
  };
  const bulkTag = (event) => {
    event.preventDefault();
    if (!parseTags(bulkTags).length) return;
    setLinks((current) => addTags(current, selected, bulkTags));
    setBulkTags('');
    setSelected(null);
  };
  const bulkTrash = () => {
    setLinks((current) => trashLinks(current, selected));
    notify(`${selected.length} link(s) na lixeira`);
    setSelected(null);
  };

  const rowProps = {
    collections: allCollections,
    selecting,
    onToggleSelect: toggleSelect,
    onLongPress: startSelect,
    onOpen: handleOpen,
    onMove: move,
    onTrash: trashOne,
    onFavorite: favorite,
  };

  const listFor = (items, empty) => (items.length ? (
    <ul className="links-list">
      {sortLinks(items, settings.sort).map((link) => (
        <LinkRow key={link.id} link={link} selected={Boolean(selected?.includes(link.id))} {...rowProps} />
      ))}
    </ul>
  ) : <p className="links-empty">{empty}</p>);

  const selectionBar = selecting && (
    <div className="links-selection" role="toolbar" aria-label="Seleção múltipla">
      <strong>{`${selected.length} selecionado(s)`}</strong>
      <select aria-label="Mover selecionados" value="" disabled={!selected.length} onChange={(event) => bulkMove(event.target.value === '__inbox' ? null : event.target.value)}>
        <option value="" disabled>mover para…</option>
        <option value="__inbox">sem pasta</option>
        {allCollections.map((item) => <option key={item.id} value={item.id}>{collectionLabel(allCollections, item)}</option>)}
      </select>
      <form onSubmit={bulkTag} className="links-inline-form">
        <input aria-label="Etiquetar selecionados" placeholder="#etiqueta" value={bulkTags} onChange={(e) => setBulkTags(e.target.value)} />
        <button type="submit" disabled={!selected.length}>etiquetar</button>
      </form>
      <button type="button" disabled={!selected.length} onClick={bulkTrash}>excluir</button>
      <button type="button" onClick={() => setSelected(null)}>cancelar</button>
    </div>
  );

  const saveSheet = (
    <LinkSaveSheet
      sheet={sheet}
      collections={allCollections}
      nameOf={nameOf}
      onChange={patchSheet}
      onSubmit={submitSheet}
      onMoveDuplicate={moveDuplicate}
      onClose={() => setSheet(null)}
    />
  );

  if (view !== 'home' && view !== 'inbox' && view !== 'settings' && !currentCollection) {
    setView('home');
    return null;
  }

  if (view === 'settings') {
    return (
      <>
        <LinksSettings
          settings={settings}
          onSettings={(changes) => setStoredSettings({ ...storedSettings, ...changes })}
          links={allLinks}
          collections={allCollections}
          trash={trash}
          onRestore={(id) => setLinks((current) => restoreLinks(current, [id]))}
          onEmptyTrash={() => setLinks((current) => current.filter((item) => !item.deletedAt))}
          onBack={() => goto('home')}
        />
      </>
    );
  }

  if (view === 'inbox') {
    const queue = triageQueue(allLinks, deferred);
    const current = queue[0];
    return (
      <section className="links-page" aria-label="Links">
        <header className="links-head">
          <h2>caixa</h2>
          <span className="links-hint">{`${queue.length} restantes`}</span>
        </header>
        {!current ? <p className="links-empty">caixa vazia, tudo organizado.</p> : (
          <>
            <article className="links-triage-card" aria-live="polite">
              <strong>{current.title}</strong>
              <span>{`${current.domain}`}</span>
              {current.note && <span className="links-note">{current.note}</span>}
              <a href={current.url} target="_blank" rel="noopener noreferrer" onClick={(event) => handleOpen(event, current)}>
                abrir link
              </a>
            </article>
            <div className="links-chips" role="group" aria-label="Mover para coleção">
              {allCollections.filter((item) => !item.archived).map((item) => (
                <button key={item.id} type="button" onClick={() => move(current.id, item.id)}>
                  {collectionLabel(allCollections, item)}
                </button>
              ))}
              {newName === null ? (
                <button type="button" className="links-chip-new" onClick={() => setNewName('')}>+ coleção</button>
              ) : (
                <form ref={newCollectionFormRef} onSubmit={createFolder} className="links-inline-form links-chip-new-form">
                  <input className="links-search links-folder-input" aria-label="Nome da coleção" value={newName} onChange={(e) => setNewName(e.target.value)} />
                  <button type="submit" className="links-folder-create-button">criar</button>
                </form>
              )}
            </div>
            <div className="links-triage-actions">
              <button type="button" aria-label="Descartar link" title="Descartar link" onClick={() => trashOne(current.id)}>
                <Trash size={16} aria-hidden="true" />
              </button>
              <button type="button" onClick={() => setDeferred((list) => [...list.filter((id) => id !== current.id), current.id])}>
                depois
              </button>
            </div>
          </>
        )}
      </section>
    );
  }

  if (view !== 'home') {
    const children = allCollections.filter((item) => item.parentId === view);
    const items = visible.filter((item) => item.collectionId === view);
    const shown = filterLinks(searching && query.trim() ? searchLinks(items, query) : items, filter);
    const accent = currentCollection.color || COLLECTION_COLORS[0];
    return (
      <section className="links-page" aria-label="Links" style={{ '--links-accent': accent }}>
        <header className="links-head">
          {renaming === null ? <h2>{currentCollection.name}</h2> : (
            <form className="links-inline-form" onSubmit={rename}>
              <input className="links-rename-input" aria-label="Novo nome" value={renaming} onChange={(e) => setRenaming(e.target.value)} autoFocus />
              <button type="submit" className="links-folder-create-button">salvar</button>
            </form>
          )}
          <button
            type="button"
            className="links-icon-btn links-action-btn"
            aria-label="Menu da coleção"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((value) => !value)}
          >
            <DotsThreeVertical size={18} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="links-icon-btn links-action-btn"
            aria-label="Buscar nesta coleção"
            aria-pressed={searching}
            onClick={() => { setSearching((value) => !value); setQuery(''); }}
          >
            <MagnifyingGlass size={18} aria-hidden="true" />
          </button>
        </header>
        {menuOpen && (
          <div className="links-menu" role="group" aria-label="Menu da coleção">
            <div className="links-menu-actions">
              {!currentCollection.parentId && (
                <button
                  type="button"
                  className="links-menu-secondary"
                  onClick={() => { setSubName(''); setMenuOpen(false); }}
                  aria-label="Nova subpasta"
                  title="Nova subpasta"
                >
                  <FolderPlus size={18} aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                className="links-menu-secondary"
                onClick={() => { patchCollection({ archived: !currentCollection.archived }); setMenuOpen(false); }}
                aria-label={currentCollection.archived ? 'Desarquivar coleção' : 'Arquivar coleção'}
                title={currentCollection.archived ? 'Desarquivar coleção' : 'Arquivar coleção'}
              >
                <Archive size={18} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="links-menu-edit"
                onClick={() => { setRenaming(currentCollection.name); setMenuOpen(false); }}
                aria-label={`Editar coleção ${currentCollection.name}`}
                title="Editar coleção"
              >
                <PencilSimple size={18} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="links-menu-delete"
                onClick={() => deleteCollection(view)}
                aria-label={`Excluir coleção ${currentCollection.name}`}
                title="Excluir coleção"
              >
                <Trash size={18} aria-hidden="true" />
              </button>
            </div>
            <div className="links-menu-swatches links-menu-colors" role="group" aria-label="Cor">
              {COLLECTION_COLORS.map((color) => (
                <button key={color} type="button" aria-label={`Cor ${color}`} aria-pressed={currentCollection.color === color} style={{ background: color }} onClick={() => patchCollection({ color })} />
              ))}
            </div>
            <div className="links-menu-swatches links-menu-icons" role="group" aria-label="Ícone">
              {COLLECTION_ICONS.map((icon) => {
                const Icon = ICONS[icon];
                return (
                  <button key={icon} type="button" aria-label={`Ícone ${icon}`} aria-pressed={currentCollection.icon === icon} onClick={() => patchCollection({ icon })}>
                    <Icon size={16} aria-hidden="true" />
                  </button>
                );
              })}
            </div>
            <label className="links-menu-field links-menu-select-field">
              atividade de foco
              <select value={currentCollection.goal || ''} onChange={(event) => patchCollection({ goal: event.target.value })}>
                <option value="">nenhuma</option>
                {goalNames.map((name) => <option key={name} value={name}>{name}</option>)}
              </select>
            </label>
          </div>
        )}
        <p className="links-hint">
          {`${items.length} ${items.length === 1 ? 'link' : 'links'}${children.length ? ` · ${children.length} ${children.length === 1 ? 'pasta' : 'pastas'}` : ''}`}
        </p>
        <div className="links-filters">
          <div className="links-toggle" role="group" aria-label="Filtro">
            {FILTERS.map(([value, label]) => (
              <button key={value} type="button" aria-label={label} aria-pressed={filter === value} onClick={() => setFilter(value)}>
                {value === 'favoritos' ? (
                  <HugeiconsIcon icon={RatingStarIcon} size={16} fill="currentColor" strokeWidth={1.5} aria-hidden="true" />
                ) : label}
              </button>
            ))}
          </div>
        </div>
        {searching && (
          <div className="links-search-wrap">
            <input className="links-search" type="search" aria-label="Buscar nesta coleção" placeholder="título, site, etiqueta" value={query} onChange={(e) => setQuery(e.target.value)} autoFocus />
            {query && <button type="button" className="links-search-clear" aria-label="Limpar busca" onClick={() => setQuery('')}><X size={14} weight="bold" aria-hidden="true" /></button>}
          </div>
        )}
        {selectionBar}
        {listFor(shown, filter === 'todos' ? 'nenhum link nesta coleção.' : 'nada neste filtro.')}
        {children.map((item) => (
          <button
            key={item.id}
            type="button"
            className="links-subfolder"
            style={{ '--links-subfolder-color': item.color || COLLECTION_COLORS[0] }}
            onClick={() => goto(item.id)}
          >
            {(() => {
              const Icon = ICONS[item.icon] || Folder;
              return <Icon className="links-subfolder-icon" size={16} aria-hidden="true" />;
            })()}
            <span>subpasta: </span>
            <span className="links-subfolder-name">{item.name}</span>
            <span>{` (${collectionStats(visible, item.id).total})`}</span>
          </button>
        ))}
        {subName !== null && (
          <form className="links-inline-form" onSubmit={(event) => createFolder(event, view)}>
            <input className="links-search links-folder-input" aria-label="Nome da subpasta" placeholder="nome da subpasta" value={subName} onChange={(e) => setSubName(e.target.value)} autoFocus />
            <button type="button" className="links-folder-cancel-button" onClick={() => setSubName(null)}>
              cancelar
            </button>
            <button type="submit" className="links-folder-create-button">criar</button>
          </form>
        )}
        <button type="button" className="links-fab" aria-label="Salvar link nesta coleção" onClick={() => openSheet()}>
          <Plus size={22} aria-hidden="true" />
        </button>
        {saveSheet}
      </section>
    );
  }

  const found = query.trim() ? searchLinks(visible, query) : null;
  const topLevel = allCollections.filter((item) => !item.parentId && (settings.showArchived || !item.archived));
  const cards = [
    { id: 'inbox', name: 'sem pasta', icon: 'folder', color: '', ...inbox },
    ...topLevel.map((item) => ({
      ...item,
      ...collectionStats(visible, item.id),
      folders: allCollections.filter((child) => child.parentId === item.id).length,
    })),
  ];

  const linksToolbar = (
    <>
      <header className="links-toolbar">
        <span className="links-spacer" />
        <button
          type="button"
          className="focus-home-library-button start-play-button links-hint-button"
          aria-label="Como usar os links"
          title="Como usar os links"
          onClick={() => setOnboardingOpen(true)}
        >
          <Info size={16} aria-hidden="true" />
        </button>
        <button type="button" className="links-icon-btn links-action-btn" aria-label="Nova coleção" onClick={() => setNewName('')}>
          <FolderPlus size={18} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="links-icon-btn links-action-btn"
          aria-label="Buscar links"
          aria-pressed={searching}
          onClick={() => { setSearching((value) => !value); setQuery(''); }}
        >
          <MagnifyingGlass size={18} aria-hidden="true" />
        </button>
      </header>

      {searching && (
        <div className="links-search-wrap">
          <input
            className="links-search"
            type="search"
            aria-label="Buscar links"
            placeholder="título, site, etiqueta ou nota"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            autoFocus
          />
          {query && <button type="button" className="links-search-clear" aria-label="Limpar busca" onClick={() => setQuery('')}><X size={14} weight="bold" aria-hidden="true" /></button>}
        </div>
      )}
    </>
  );

  return (
    <section className="links-page" aria-label="Links">
      {found ? (
        <>
          {linksToolbar}
          {selectionBar}
          {listFor(found, 'Nenhum link encontrado.')}
        </>
      ) : (
        <>
          <h1 className="links-title">
            salve agora.
            <br />
            ache quando quiser.
          </h1>

          <form className="links-capture" onSubmit={(event) => { event.preventDefault(); quickSave(draft); }}>
            <div className="links-capture-field">
              <input
                aria-label="Colar link"
                placeholder="# colar link"
                value={draft}
                onFocus={detectClipboard}
                onChange={(e) => { setDraft(e.target.value); setClip(''); }}
              />
              <button type="button" className="links-icon-btn" aria-label="Colar e salvar da área de transferência" onClick={paste}>
                <ClipboardText size={18} aria-hidden="true" />
              </button>
            </div>
            <button type="button" className="primary nexo-welcome-neobrutalist-button links-add-button" aria-label="Adicionar novo link" onClick={() => openSheet()}>
              <Plus size={16} aria-hidden="true" /> novo
            </button>
          </form>

          {clip && (
            <p className="links-clip" role="status">
              {`salvar link copiado? ${clip.length > 36 ? `${clip.slice(0, 36)}…` : clip} `}
              <button type="button" className="links-text-btn links-clip-action" onClick={() => quickSave(clip)}>salvar</button>
              <button type="button" className="links-text-btn links-clip-action" onClick={() => setClip('')}>dispensar</button>
            </p>
          )}

          {inbox.total > 0 && (
            <article className="links-inbox">
              <span>
                <strong>{inbox.total} {inbox.total === 1 ? 'link' : 'links'} na caixa</strong>
                <small>organizar agora</small>
              </span>
              <button type="button" className="links-inbox-action" aria-label="Organizar links na caixa" onClick={() => goto('inbox')}>
                <ArrowRight size={18} weight="bold" aria-hidden="true" />
              </button>
            </article>
          )}

          <div className="links-section-head">
            <button type="button" className="links-icon-btn links-settings-btn" aria-label="Configurações de links" onClick={() => goto('settings')}>
              <Gear size={14} weight="fill" aria-hidden="true" />
            </button>
            <h2>minhas coleções</h2>
            <div className="links-toggle" role="group" aria-label="Layout">
              <button type="button" aria-pressed={layout === 'grade'} aria-label="Grade" onClick={() => setLayout('grade')}>
                <GridFour size={16} aria-hidden="true" />
              </button>
              <button type="button" aria-pressed={layout === 'lista'} aria-label="Lista" onClick={() => setLayout('lista')}>
                <ListBullets size={16} aria-hidden="true" />
              </button>
            </div>
          </div>

          {linksToolbar}

          <ul className={`links-collections ${layout === 'lista' ? 'is-list' : ''}`}>
            {cards.map((item) => {
              const Icon = ICONS[item.icon] || Folder;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    className="links-card"
                    style={item.color ? { '--links-accent': item.color } : undefined}
                    onClick={() => goto(item.id)}
                  >
                    <Icon size={22} aria-hidden="true" />
                    <strong>{item.name}{item.archived ? ' (arquivada)' : ''}</strong>
                    <small>
                      {item.total} {item.total === 1 ? 'link' : 'links'}
                      {item.folders > 0 && ` · ${item.folders} ${item.folders === 1 ? 'pasta' : 'pastas'}`}
                      {item.fresh > 0 && <em className="links-new">{item.fresh} novo</em>}
                    </small>
                  </button>
                </li>
              );
            })}
            <li className={newName !== null ? 'is-creating-collection' : undefined}>
              {newName === null ? (
                <button type="button" className="links-card links-card-new links-card-new-trigger" onClick={() => setNewName('')}>
                  <Plus size={18} aria-hidden="true" /> nova coleção
                </button>
              ) : (
                <form className="links-card links-card-new" onSubmit={createFolder}>
                  <input
                    className="links-search links-folder-input"
                    aria-label="Nome da coleção"
                    placeholder="nome"
                    value={newName}
                    onChange={(event) => setNewName(event.target.value)}
                    autoFocus
                  />
                  <button type="button" className="links-folder-cancel-button" onClick={() => setNewName(null)}>
                    cancelar
                  </button>
                  <button type="submit" className="links-folder-create-button">criar</button>
                </form>
              )}
            </li>
          </ul>
        </>
      )}
      {saveSheet}
      <Modal
        open={onboardingSeen !== true || onboardingOpen}
        title="bem-vindo aos links"
        onClose={closeOnboarding}
        className="links-onboarding-modal"
        showClose={false}
      >
        <p className="links-onboarding-intro">guarde o que você quer ler, estudar ou usar depois, tudo organizado em um só lugar.</p>
        <ol className="links-onboarding-steps">
          <li><b>cole um link</b> no campo do topo ou use o botão de colar para salvar direto da área de transferência.</li>
          <li><b>crie coleções</b> com o ícone de pasta para agrupar links por assunto ou objetivo.</li>
          <li><b>use tags e estrelas</b> para achar e priorizar o que importa; a caixa guarda o que ainda não tem pasta.</li>
          <li><b>alterne grade ou lista</b> para escolher como ver suas coleções.</li>
        </ol>
        <button
          type="button"
          className="primary start nexo-welcome-start-button nexo-welcome-neobrutalist-button"
          onClick={closeOnboarding}
        >
          entendi
        </button>
      </Modal>
    </section>
  );
}
