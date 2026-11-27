import React, { useEffect, useMemo, useRef, useState } from 'react';
import { MagnifyingGlass, Trash, UploadSimple } from '@phosphor-icons/react';
import MarkdownEditor, { blocksToMarkdown } from '../components/MarkdownEditor.jsx';
import { useStored } from '../hooks/useStored.js';
import { createPlanItem } from '../models/plan.js';
import { currentStorageScope } from '../lib/accountStorage32_3_3.js';
import { planItemMeta } from '../lib/planItemMeta.js';
import { normalizeEditorGuideTasks } from '../lib/editorGuide.js';
import { createTextPage, markdownFilename, searchTaskNotes, searchTextPages, tasksWithNotes, validateTextPages } from '../lib/textPages.js';
import s from './Pages.module.css';

const MAX_MARKDOWN_BYTES = 2_000_000;

function pagePreview(content) {
  return String(content || '').replace(/[`*_~#>|-]/g, ' ').replace(/\s+/g, ' ').trim() || 'Página vazia';
}

function safePages(value) {
  try {
    return { pages: validateTextPages(value), error: '' };
  } catch (error) {
    return { pages: [], error: error instanceof Error ? error.message : 'Não foi possível ler as páginas locais.' };
  }
}

function safeTaskItems(value) {
  return Array.isArray(value)
    ? { items: value, error: '' }
    : { items: [], error: 'As notas das tarefas não puderam ser exibidas porque os dados locais estão inválidos.' };
}

export default function Pages({ routeMode = false }) {
  const [storedPages, setStoredPages] = useStored('pages-v1', []);
  const [storedTaskItems, setStoredTaskItems] = useStored('plan-items', []);
  const [selectedEntry, setSelectedEntry] = useState(null);
  const [mobileEditorOpen, setMobileEditorOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [feedback, setFeedback] = useState('');
  const [importing, setImporting] = useState(false);
  const fileInputRef = useRef(null);
  const draftRef = useRef(null);
  const mountedRef = useRef(false);
  const importRunRef = useRef(0);
  const { pages, error: dataError } = useMemo(() => safePages(storedPages), [storedPages]);
  const { items: taskItems, error: taskItemsError } = useMemo(() => safeTaskItems(storedTaskItems), [storedTaskItems]);
  const linkedTasks = useMemo(() => tasksWithNotes(taskItems), [taskItems]);
  const visiblePages = searchTextPages(pages, query);
  const visibleTaskNotes = searchTaskNotes(linkedTasks, query);
  const selectedPage = selectedEntry?.kind === 'page'
    ? pages.find((page) => page.id === selectedEntry.id) || null
    : null;
  const selectedTask = selectedEntry?.kind === 'task'
    ? linkedTasks.find((item) => item.id === selectedEntry.id) || null
    : null;
  const selectedDocument = selectedPage
    ? { kind: 'page', id: selectedPage.id, title: selectedPage.title, content: selectedPage.content }
    : selectedTask
      ? { kind: 'task', id: selectedTask.id, title: (typeof selectedTask.title === 'string' && selectedTask.title.trim()) || 'Tarefa sem título', content: selectedTask.notes }
      : null;

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      importRunRef.current += 1;
    };
  }, []);

  useEffect(() => {
    setStoredTaskItems((current) => normalizeEditorGuideTasks(current));
  }, [setStoredTaskItems]);

  useEffect(() => {
    if (!routeMode) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [routeMode]);

  useEffect(() => {
    if (!selectedEntry) return;
    const exists = selectedEntry.kind === 'page'
      ? pages.some((page) => page.id === selectedEntry.id)
      : linkedTasks.some((task) => task.id === selectedEntry.id);
    if (exists) return;
    setSelectedEntry(null);
    setMobileEditorOpen(false);
    draftRef.current = null;
  }, [linkedTasks, pages, selectedEntry]);

  const createPage = () => {
    const page = createTextPage();
    setStoredPages((current) => [...validateTextPages(current), page]);
    setSelectedEntry({ kind: 'page', id: page.id });
    setMobileEditorOpen(true);
    setFeedback('');
  };

  const savePage = (pageId, values) => {
    setStoredPages((current) => validateTextPages(current).map((page) => (page.id === pageId
      ? {
        ...page,
        title: values.title.trim() || 'Sem título',
        content: blocksToMarkdown(values.blocks),
        noteBlockStyles: values.noteBlockStyles,
        tags: values.tags,
        attachments: values.attachments,
        headerColor: values.headerColor,
        titleIcon: values.titleIcon,
        updatedAt: Date.now(),
      }
      : page)));
  };

  const saveTaskNote = (taskId, values) => {
    const notes = blocksToMarkdown(values.blocks);
    setStoredTaskItems((current) => {
      if (!Array.isArray(current)) return current;
      return current.map((item) => (item?.id === taskId
        ? createPlanItem({
          ...item,
          title: values.title.trim() || 'Sem título',
          notes,
          noteBlockStyles: values.noteBlockStyles,
          headerColor: values.headerColor,
          titleIcon: values.titleIcon,
          tags: values.tags,
          attachments: values.attachments,
        })
        : item));
    });
  };

  const importMarkdown = async (event) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;
    if (file.size > MAX_MARKDOWN_BYTES) {
      setFeedback('O arquivo ultrapassa o limite de 2 MB.');
      return;
    }
    const run = importRunRef.current + 1;
    importRunRef.current = run;
    const scope = currentStorageScope();
    setImporting(true);
    setFeedback('');
    try {
      const content = await file.text();
      if (!mountedRef.current || importRunRef.current !== run || currentStorageScope() !== scope) return;
      const title = file.name.replace(/\.(?:md|markdown)$/i, '').replace(/[-_]+/g, ' ').trim() || 'Markdown importado';
      const page = createTextPage({ title, content });
      setStoredPages((current) => [...validateTextPages(current), page]);
      setSelectedEntry({ kind: 'page', id: page.id });
      setMobileEditorOpen(true);
      setFeedback('Arquivo Markdown importado como uma nova página.');
    } catch (importError) {
      if (!mountedRef.current || importRunRef.current !== run || currentStorageScope() !== scope) return;
      setFeedback(importError instanceof Error ? `Não foi possível importar o arquivo: ${importError.message}` : 'Não foi possível importar o arquivo.');
    } finally {
      if (mountedRef.current && importRunRef.current === run && currentStorageScope() === scope) setImporting(false);
    }
  };

  const exportMarkdown = () => {
    if (!selectedDocument) return;
    try {
      const draft = draftRef.current?.kind === selectedDocument.kind
        && draftRef.current?.id === selectedDocument.id ? draftRef.current : null;
      const markdown = draft?.markdown ?? selectedDocument.content;
      const title = draft?.title || selectedDocument.title;
      const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
      const urlApi = URL;
      const url = urlApi.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = markdownFilename(title);
      link.click();
      window.setTimeout(() => urlApi.revokeObjectURL(url), 0);
      setFeedback(selectedDocument.kind === 'task' ? 'Nota da tarefa exportada.' : 'Markdown exportado.');
    } catch (exportError) {
      setFeedback(exportError instanceof Error ? `Não foi possível exportar a página: ${exportError.message}` : 'Não foi possível exportar a página.');
    }
  };

  const deletePage = () => {
    if (!selectedPage || !window.confirm(`Excluir “${selectedPage.title}”? Esta ação não pode ser desfeita.`)) return;
    setStoredPages((current) => validateTextPages(current).filter((page) => page.id !== selectedPage.id));
    setSelectedEntry(null);
    setMobileEditorOpen(false);
    setFeedback('Página excluída.');
  };

  return (
    <section className={`${s.workspace}${routeMode ? ` ${s.routeOverlay}` : ''}${mobileEditorOpen ? ` ${s.editorOpen}` : ''}`} aria-label="Páginas locais">
      <aside className={s.sidebar} aria-label="Navegação de páginas">
        <header className={s.sidebarHeader}>
          <div>
            <p className={s.eyebrow}>ESPAÇO PESSOAL</p>
            <h1>Páginas</h1>
          </div>
          <button type="button" className={s.newButton} onClick={createPage} disabled={Boolean(dataError)}>
            Nova página
          </button>
        </header>
        <p className={s.localNote}>Páginas e notas de tarefas salvas neste dispositivo.</p>
        <label className={s.searchBox}>
          <MagnifyingGlass size={17} aria-hidden="true" />
          <span className={s.visuallyHidden}>Buscar documentos pessoais</span>
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar páginas e notas de tarefas" aria-label="Buscar documentos pessoais" />
        </label>
        <div className={s.importRow}>
          <button type="button" onClick={() => fileInputRef.current?.click()} disabled={importing || Boolean(dataError)}>
            <UploadSimple size={16} aria-hidden="true" /> {importing ? 'Importando…' : 'Importar Markdown'}
          </button>
          <input
            ref={fileInputRef}
            className={s.visuallyHidden}
            type="file"
            accept=".md,.markdown,text/markdown,text/plain"
            aria-label="Selecionar arquivo Markdown para importar"
            tabIndex={-1}
            onChange={importMarkdown}
          />
        </div>
        {dataError && <p className={s.error} role="alert">{dataError}</p>}
        {taskItemsError && <p className={s.error} role="alert">{taskItemsError}</p>}
        {feedback && <p className={s.feedback} role="status">{feedback}</p>}
        <nav className={s.pageList} aria-label="Documentos pessoais">
          {visiblePages.length > 0 && <div className={s.listGroupTitle}>Páginas</div>}
          {visiblePages.map((page) => (
            <button
              key={`page:${page.id}`}
              type="button"
              className={`${s.pageItem}${selectedEntry?.kind === 'page' && selectedEntry.id === page.id ? ` ${s.selected}` : ''}`}
              aria-current={selectedEntry?.kind === 'page' && selectedEntry.id === page.id ? 'page' : undefined}
              onClick={() => { setSelectedEntry({ kind: 'page', id: page.id }); setMobileEditorOpen(true); setFeedback(''); }}
            >
              <span className={s.pageTitle}>{page.title || 'Sem título'}</span>
              <span className={s.pagePreview}>{pagePreview(page.content)}</span>
            </button>
          ))}
          {visibleTaskNotes.length > 0 && <div className={s.listGroupTitle}>Notas de tarefas</div>}
          {visibleTaskNotes.map((task) => (
            <button
              key={`task:${task.id}`}
              type="button"
              className={`${s.pageItem}${selectedEntry?.kind === 'task' && selectedEntry.id === task.id ? ` ${s.selected}` : ''}`}
              aria-current={selectedEntry?.kind === 'task' && selectedEntry.id === task.id ? 'page' : undefined}
              aria-label={`Abrir nota vinculada da tarefa ${task.title || 'sem título'}`}
              onClick={() => { setSelectedEntry({ kind: 'task', id: task.id }); setMobileEditorOpen(true); setFeedback(''); }}
            >
              <span className={s.pageTitle}>{(typeof task.title === 'string' && task.title.trim()) || 'Tarefa sem título'}</span>
              <span className={s.pagePreview}>{pagePreview(task.notes)}</span>
              <span className={s.linkedLabel}>NOTA VINCULADA À TAREFA</span>
            </button>
          ))}
          {!visiblePages.length && !visibleTaskNotes.length && (
            <p className={s.emptyList}>{query ? 'Nenhum documento corresponde à busca.' : 'Crie uma página ou adicione notas a uma tarefa.'}</p>
          )}
        </nav>
        <footer className={s.sidebarFooter}>Páginas e notas de tarefas usam os dados locais do Nexo; as notas permanecem vinculadas às tarefas.</footer>
      </aside>

      <div className={s.editorPane}>
        {selectedDocument ? (
          <>
            <div className={s.documentActions}>
              <span>{selectedTask ? 'Nota vinculada · tarefa' : 'Documento local'}</span>
              <div>
                <button type="button" className={s.exportButton} onClick={exportMarkdown} aria-label={selectedTask ? 'Exportar nota da tarefa como Markdown' : 'Exportar página como Markdown'}>
                  Exportar .md
                </button>
                {selectedPage && (
                  <button type="button" className={s.deleteButton} onClick={deletePage} aria-label={`Excluir página ${selectedPage.title}`}>
                    <Trash size={17} aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
            <MarkdownEditor
              key={`${selectedDocument.kind}:${selectedDocument.id}`}
              documentMode
              taskTitle={selectedDocument.title}
              taskMeta={selectedTask ? planItemMeta(selectedTask) : []}
              titleAriaLabel={selectedTask ? 'Título da tarefa' : 'Título da página'}
              initialNotes={selectedPage?.content ?? selectedTask?.notes ?? ''}
              initialNoteBlockStyles={selectedPage?.noteBlockStyles || selectedTask?.noteBlockStyles || []}
              initialTags={selectedPage?.tags || selectedTask?.tags || []}
              initialAttachments={selectedPage?.attachments || selectedTask?.attachments || []}
              initialHeaderColor={selectedPage?.headerColor || selectedTask?.headerColor}
              initialTitleIcon={selectedPage?.titleIcon || selectedTask?.titleIcon}
              onSave={(values) => (selectedPage
                ? savePage(selectedPage.id, values)
                : saveTaskNote(selectedTask.id, values))}
              onDraftChange={(draft) => { draftRef.current = { ...draft, kind: selectedDocument.kind, id: selectedDocument.id }; }}
              onBack={() => { setSelectedEntry(null); setMobileEditorOpen(false); }}
            />
          </>
        ) : (
          <div className={s.welcome}>
            <span className={s.welcomeIcon} aria-hidden="true">✎</span>
            <h2>Um espaço para suas ideias</h2>
            <p>Crie páginas, organize seus pensamentos e continue escrevendo sem conexão.</p>
            <button type="button" className={s.newButton} onClick={createPage} disabled={Boolean(dataError)}>
              Criar primeira página
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
