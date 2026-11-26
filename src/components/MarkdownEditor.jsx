import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowClockwise, ArrowCounterClockwise, CaretDown, Check, LinkSimple, ListChecks,
  Paperclip, Plus, Table, TextAa, Trash, X,
} from '@phosphor-icons/react';
import s from './MarkdownEditor.module.css';
import { focusColors } from './focusColors.js';
import { focusIconOptions } from './focusIcons.js';
import { parseInline, hasInlineFormatting } from '../lib/inlineMarkdown.js';
import { emptyTable, isTableBlock, isTableLine, parseTable, serializeTable } from '../lib/markdownTable.js';
import { normalizeAttachments, normalizeTags } from '../models/plan.js';

const BLOCK_TYPES = [
  ['p', '¶', 'Texto'],
  ['h1', 'H1', 'Título 1'],
  ['h2', 'H2', 'Título 2'],
  ['h3', 'H3', 'Subtítulo'],
  ['bullet', '•', 'Lista'],
  ['check', '☑', 'Checklist'],
  ['quote', '"', 'Citação'],
  ['code', '</>', 'Código'],
];

const META_COLORS = {
  orange: '#ff7015',
  purple: '#8b5cf6',
  zinc: '#71717a',
  red: '#ef4444',
  yellow: '#ffd21f',
  green: '#22c55e',
  blue: '#3b82f6',
};

const newId = () => `markdown-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

export function markdownToBlocks(markdown = '') {
  const lines = String(markdown).split('\n');
  const blocks = [];
  let codeLines = null;
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    const trimmed = line.trim();
    if (!codeLines && isTableLine(line)) {
      let end = index;
      while (end < lines.length && isTableLine(lines[end])) end += 1;
      const group = lines.slice(index, end);
      if (isTableBlock(group)) {
        blocks.push({ id: newId(), type: 'table', content: group.join('\n'), checked: false });
        index = end - 1;
        continue;
      }
    }
    if (/^```/.test(trimmed)) {
      if (codeLines) {
        blocks.push({ id: newId(), type: 'code', content: codeLines.join('\n'), checked: false });
        codeLines = null;
      } else {
        codeLines = [];
      }
      continue;
    }
    if (codeLines) {
      codeLines.push(line);
      continue;
    }
    if (/^[-*•](?:\s+.*)?$/.test(trimmed)) {
      blocks.push({ id: newId(), type: 'bullet', content: trimmed.replace(/^[-*•]\s*/, ''), checked: false });
      continue;
    }
    if (/^\[[ xX]\](?:\s+.*)?$/.test(trimmed)) {
      blocks.push({ id: newId(), type: 'check', content: trimmed.replace(/^\[[ xX]\]\s*/, ''), checked: /^\[[xX]\]/.test(trimmed) });
      continue;
    }
    if (/^###(?:\s+.*)?$/.test(trimmed)) {
      blocks.push({ id: newId(), type: 'h3', content: trimmed.replace(/^###\s*/, ''), checked: false });
      continue;
    }
    if (/^##(?:\s+.*)?$/.test(trimmed)) {
      blocks.push({ id: newId(), type: 'h2', content: trimmed.replace(/^##\s*/, ''), checked: false });
      continue;
    }
    if (/^#(?:\s+.*)?$/.test(trimmed)) {
      blocks.push({ id: newId(), type: 'h1', content: trimmed.replace(/^#\s*/, ''), checked: false });
      continue;
    }
    if (/^>(?:\s?.*)?$/.test(trimmed)) {
      blocks.push({ id: newId(), type: 'quote', content: trimmed.replace(/^>\s?/, ''), checked: false });
      continue;
    }
    blocks.push({ id: newId(), type: 'p', content: line, checked: false });
  }
  if (codeLines) blocks.push({ id: newId(), type: 'code', content: codeLines.join('\n'), checked: false });
  return blocks.length ? blocks : [{ id: newId(), type: 'p', content: '', checked: false }];
}

export function blocksToMarkdown(blocks = []) {
  return blocks.map((block) => {
    const content = String(block.content || '');
    if (block.type === 'h1') return `# ${content}`.trimEnd();
    if (block.type === 'h2') return `## ${content}`.trimEnd();
    if (block.type === 'h3') return `### ${content}`.trimEnd();
    if (block.type === 'bullet') return `- ${content}`.trimEnd();
    if (block.type === 'check') return `[${block.checked ? 'x' : ' '}] ${content}`.trimEnd();
    if (block.type === 'quote') return `> ${content}`.trimEnd();
    if (block.type === 'code') return `\`\`\`\n${content}\n\`\`\``;
    if (block.type === 'table') return content;
    return content;
  }).join('\n');
}

function renderTokens(tokens, prefix = '') {
  return tokens.map((token, index) => {
    const key = `${prefix}${index}`;
    if (token.type === 'text') return token.text;
    if (token.type === 'code') return <code key={key} className={s.inlineCode}>{token.text}</code>;
    const children = token.children ? renderTokens(token.children, key) : null;
    if (token.type === 'bold') return <strong key={key}>{children}</strong>;
    if (token.type === 'italic') return <em key={key}>{children}</em>;
    if (token.type === 'strike') return <s key={key}>{children}</s>;
    if (token.type === 'underline') return <u key={key}>{children}</u>;
    return (
      <a key={key} className={s.inlineLink} href={token.href} target="_blank" rel="noopener noreferrer">
        {children}
      </a>
    );
  });
}

function TableBlock({ block, onFocus, onChange }) {
  const rows = useMemo(() => parseTable(block.content), [block.content]);
  const update = (next) => onChange({ ...block, content: serializeTable(next) });
  const width = rows[0].length;
  return (
    <div className={s.tableWrap} data-block-id={block.id} onFocusCapture={() => onFocus(block.id)}>
      <div className={s.tableScroll}>
        <table className={s.table}>
          <tbody>
            {rows.map((row, r) => (
              <tr key={r}>
                {row.map((cell, c) => (
                  <td key={c}>
                    <input
                      className={`${s.cell}${r === 0 ? ` ${s.cellHead}` : ''}`}
                      value={cell}
                      spellCheck={false}
                      aria-label={`Linha ${r + 1}, coluna ${c + 1}`}
                      onChange={(event) => update(rows.map((current, ri) => (ri === r
                        ? current.map((value, ci) => (ci === c ? event.target.value : value))
                        : current)))}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className={s.tableActions}>
        <button type="button" onClick={() => update([...rows, Array(width).fill('')])}>+ linha</button>
        <button type="button" onClick={() => update(rows.map((row) => [...row, '']))}>+ coluna</button>
        <button type="button" disabled={rows.length <= 2} onClick={() => update(rows.slice(0, -1))}>− linha</button>
        <button type="button" disabled={width <= 1} onClick={() => update(rows.map((row) => row.slice(0, -1)))}>− coluna</button>
      </div>
    </div>
  );
}

function Block({ block, focused, onFocus, onOpenType, onChange, onDelete, onResetStyle, onInsertAfter, onMergePrevious, onNavigate, hideHandle }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    if (!ref.current) return;
    ref.current.style.height = 'auto';
    ref.current.style.height = `${ref.current.scrollHeight}px`;
  }, [block.content, block.type]);

  const showView = !focused && block.type !== 'code' && hasInlineFormatting(block.content);
  const textStyle = block.type === 'h1' ? {
    fontSize: '28px',
    fontWeight: 800,
    lineHeight: 1.25,
    color: '#f4f4f5',
  } : block.type === 'h2' || block.type === 'h3' ? {
    fontSize: block.type === 'h2' ? '22px' : '20px',
    fontWeight: block.type === 'h2' ? 700 : 600,
    lineHeight: 1.3,
    color: '#f4f4f5',
  } : undefined;

  return (
    <div
      className={`${s.block} ${s[`block${block.type}`] || ''}${focused ? ` ${s.focused}` : ''}${block.content.includes('\n') ? ` ${s.multiline}` : ''}`}
      data-block-type={block.type}
    >
      <button
        type="button"
        className={`${s.handle}${hideHandle ? ` ${s.handleHidden}` : ''}`}
        aria-label={`Escolher estilo para ${block.content || 'este bloco'}`}
        onClick={() => {
          onFocus(block.id);
          onOpenType(block.id);
        }}
      >
        ⠿
      </button>
      {block.type === 'bullet' && <span className={s.bullet} aria-hidden="true">•</span>}
      {block.type === 'check' && (
        <button
          type="button"
          className={`${s.checkbox}${block.checked ? ` ${s.checked}` : ''}`}
          aria-label={block.checked ? 'Desmarcar item' : 'Marcar item'}
          aria-pressed={block.checked}
          onClick={() => onChange({ ...block, checked: !block.checked })}
        >
          {block.checked && <Check size={11} weight="bold" />}
        </button>
      )}
      {block.type === 'table' ? (
        <TableBlock block={block} onFocus={onFocus} onChange={onChange} />
      ) : (
      <div className={s.field}>
      {showView && (
        <div className={`${s.input} ${s.view}`} style={textStyle}>{renderTokens(parseInline(block.content))}</div>
      )}
      <textarea
        ref={ref}
        className={`${s.input}${showView ? ` ${s.inputGhost}` : ''}`}
        data-block-id={block.id}
        rows={1}
        spellCheck={false}
        value={block.content}
        style={textStyle}
        placeholder={block.type === 'code' ? 'código...' : 'escreva algo...'}
        onFocus={() => onFocus(block.id)}
        onKeyDown={(event) => {
          const { value, selectionStart, selectionEnd } = event.currentTarget;
          const atStart = selectionStart === 0 && selectionEnd === 0;
          const empty = !value;
          const allSelected = selectionStart === 0
            && selectionEnd === value.length
            && value.length > 0;
          if (event.key === 'Enter' && !event.shiftKey) {
            if (value) return;
            event.preventDefault();
            onInsertAfter(block.id, event.currentTarget.selectionStart);
            return;
          }
          if (event.key === 'Delete') {
            event.preventDefault();
            if (block.type === 'bullet' || block.type === 'check') onResetStyle(block);
            else onDelete(block.id);
            return;
          }
          if (event.key === 'Backspace' && allSelected) {
            event.preventDefault();
            if (block.type === 'bullet' || block.type === 'check') onResetStyle(block);
            else onDelete(block.id);
            return;
          }
          if (event.key === 'Backspace' && atStart) {
            event.preventDefault();
            if (block.type === 'bullet' || block.type === 'check') onResetStyle(block);
            else if (empty) onDelete(block.id);
            else onMergePrevious(block.id);
            return;
          }
          if (event.key === 'ArrowLeft' && atStart) {
            event.preventDefault();
            onNavigate(block.id, 'previous', 'end');
          } else if (event.key === 'ArrowRight' && event.selectionStart === event.currentTarget.value.length) {
            event.preventDefault();
            onNavigate(block.id, 'next', 'start');
          } else if (event.key === 'ArrowUp') {
            event.preventDefault();
            onNavigate(block.id, 'previous', 'preserve');
          } else if (event.key === 'ArrowDown') {
            event.preventDefault();
            onNavigate(block.id, 'next', 'preserve');
          }
        }}
        onChange={(event) => onChange({ ...block, content: event.target.value })}
      />
      </div>
      )}
    </div>
  );
}

export default function MarkdownEditor({
  taskTitle = '',
  taskMeta = [],
  initialNotes = '',
  initialHeaderColor = '#09090b',
  initialTitleIcon = '',
  initialTags = [],
  initialAttachments = [],
  taskCompleted = false,
  onToggleCompleted = () => {},
  onBack = () => {},
  onSave = () => {},
}) {
  const [blocks, setBlocks] = useState(() => markdownToBlocks(initialNotes));
  const [title, setTitle] = useState(taskTitle);
  const [headerColor, setHeaderColor] = useState(() => initialHeaderColor || '#09090b');
  const [titleIcon, setTitleIcon] = useState(() => initialTitleIcon || '');
  const [titleMenuOpen, setTitleMenuOpen] = useState(true);
  const [focusedId, setFocusedId] = useState(null);
  const [tags, setTags] = useState(() => normalizeTags(initialTags));
  const [attachments, setAttachments] = useState(() => normalizeAttachments(initialAttachments));
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [tagDraft, setTagDraft] = useState('');
  const [attachmentDraft, setAttachmentDraft] = useState({ name: '', url: '' });
  const [historyVersion, setHistoryVersion] = useState(0);
  const [typeOpen, setTypeOpen] = useState(false);
  const [hideHandles, setHideHandles] = useState(false);
  const [styleBarOpen, setStyleBarOpen] = useState(false);
  const [saveStatus, setSaveStatus] = useState('idle');
  const [saveError, setSaveError] = useState('');
  const saveTimerRef = useRef(null);
  const statusTimerRef = useRef(null);
  const skipAutoSaveRef = useRef(true);
  const dirtyRef = useRef(false);
  const onSaveRef = useRef(onSave);
  onSaveRef.current = onSave;
  const editorRef = useRef(null);
  const titleRef = useRef(null);
  const focusedBlock = blocks.find((block) => block.id === focusedId);
  const currentType = focusedBlock?.type || 'p';
  const blocksRef = useRef(blocks);
  blocksRef.current = blocks;

  const persist = useCallback(() => {
    window.clearTimeout(saveTimerRef.current);
    window.clearTimeout(statusTimerRef.current);
    dirtyRef.current = false;
    setSaveStatus('saving');
    const showSaved = () => {
      statusTimerRef.current = window.setTimeout(() => {
        setSaveStatus('saved');
        statusTimerRef.current = window.setTimeout(() => setSaveStatus('idle'), 2200);
      }, 700);
    };
    try {
      const result = onSaveRef.current({ title: title.trim(), blocks, headerColor, titleIcon, tags, attachments });
      if (result && typeof result.then === 'function') {
        return result.then(
          () => {
            setSaveError('');
            showSaved();
          },
          (error) => {
            const message = error instanceof Error ? error.message : 'Não foi possível salvar a tarefa.';
            setSaveError(message);
            setSaveStatus('error');
          },
        );
      }
      setSaveError('');
      showSaved();
      return null;
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'Não foi possível salvar a tarefa.');
      setSaveStatus('error');
      return null;
    }
  }, [attachments, blocks, headerColor, tags, title, titleIcon]);

  useEffect(() => {
    if (skipAutoSaveRef.current) {
      skipAutoSaveRef.current = false;
      setSaveStatus('idle');
      return undefined;
    }

    window.clearTimeout(statusTimerRef.current);
    setSaveStatus('editing');
    window.clearTimeout(saveTimerRef.current);
    dirtyRef.current = true;
    saveTimerRef.current = window.setTimeout(() => {
      persist();
    }, 1800);

    return () => window.clearTimeout(saveTimerRef.current);
  }, [attachments, blocks, headerColor, persist, tags, title, titleIcon]);

  const flushRef = useRef(() => {});
  flushRef.current = () => {
    if (!dirtyRef.current) return;
    dirtyRef.current = false;
    persist();
  };
  useEffect(() => {
    const flush = () => flushRef.current();
    const onVisibility = () => { if (document.visibilityState === 'hidden') flush(); };
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', onVisibility);
      flush();
    };
  }, []);
  const handleBack = () => {
    flushRef.current();
    onBack();
  };

  // Histórico de blocos: edições rápidas (<800ms) são agrupadas em um único passo.
  const historyRef = useRef({ past: [], future: [], current: blocks, lastAt: 0 });
  useEffect(() => {
    const history = historyRef.current;
    if (blocks === history.current) return;
    const now = Date.now();
    if (now - history.lastAt > 800) {
      history.past.push(history.current);
      if (history.past.length > 100) history.past.shift();
    }
    history.future = [];
    history.current = blocks;
    history.lastAt = now;
    setHistoryVersion((version) => version + 1);
  }, [blocks]);
  const undo = useCallback(() => {
    const history = historyRef.current;
    const previous = history.past.pop();
    if (!previous) return;
    history.future.push(history.current);
    history.current = previous;
    history.lastAt = 0;
    setBlocks(previous);
    setHistoryVersion((version) => version + 1);
  }, []);
  const redo = useCallback(() => {
    const history = historyRef.current;
    const next = history.future.pop();
    if (!next) return;
    history.past.push(history.current);
    history.current = next;
    history.lastAt = 0;
    setBlocks(next);
    setHistoryVersion((version) => version + 1);
  }, []);
  const canUndo = historyVersion >= 0 && historyRef.current.past.length > 0;
  const canRedo = historyVersion >= 0 && historyRef.current.future.length > 0;
  useEffect(() => {
    const onKeyDown = (event) => {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 'z') return;
      if (!editorRef.current?.contains(document.activeElement)) return;
      event.preventDefault();
      if (event.shiftKey) redo();
      else undo();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [redo, undo]);

  // Mantém a barra acima do teclado virtual e o bloco em edição visível.
  const pageRef = useRef(null);
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return undefined;
    let frame = 0;
    const sync = () => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => {
        const offset = Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop);
        pageRef.current?.style.setProperty('--kb', `${Math.round(offset)}px`);
        const active = document.activeElement;
        if (offset > 0 && active instanceof HTMLElement && editorRef.current?.contains(active)) {
          active.scrollIntoView({ block: 'center', behavior: 'smooth' });
        }
      });
    };
    viewport.addEventListener('resize', sync);
    viewport.addEventListener('scroll', sync);
    return () => {
      window.cancelAnimationFrame(frame);
      viewport.removeEventListener('resize', sync);
      viewport.removeEventListener('scroll', sync);
    };
  }, []);

  const addTag = () => {
    const next = normalizeTags([...tags, tagDraft]);
    setTags(next);
    setTagDraft('');
  };
  const addAttachment = () => {
    const next = normalizeAttachments([...attachments, { ...attachmentDraft, addedAt: Date.now() }]);
    if (next.length === attachments.length) return;
    setAttachments(next);
    setAttachmentDraft({ name: '', url: '' });
  };

  useEffect(() => () => {
    window.clearTimeout(saveTimerRef.current);
    window.clearTimeout(statusTimerRef.current);
  }, []);

  const updateBlock = useCallback((updated) => {
    setBlocks((current) => current.map((block) => block.id === updated.id ? updated : block));
  }, []);
  const resetBlockStyle = useCallback((block) => {
    updateBlock({ ...block, type: 'p', checked: false });
    setTypeOpen(false);
  }, [updateBlock]);
  const insertBlockAfter = useCallback((id, cursorPosition) => {
    setBlocks((current) => {
      const index = current.findIndex((block) => block.id === id);
      if (index < 0) return current;
      const currentBlock = current[index];
      const before = currentBlock.content.slice(0, cursorPosition);
      const after = currentBlock.content.slice(cursorPosition);
      const nextBlock = { id: newId(), type: currentBlock.type, content: after, checked: false };
      const next = [...current];
      next[index] = { ...currentBlock, content: before };
      next.splice(index + 1, 0, nextBlock);
      window.setTimeout(() => {
        const textarea = editorRef.current?.querySelector(`[data-block-id="${nextBlock.id}"]`);
        textarea?.focus();
      }, 0);
      return next;
    });
  }, []);
  const mergeWithPrevious = useCallback((id) => {
    setBlocks((current) => {
      const index = current.findIndex((block) => block.id === id);
      if (index <= 0) return current;
      const previous = current[index - 1];
      const currentBlock = current[index];
      const merged = { ...previous, content: `${previous.content}${currentBlock.content}` };
      const next = current.filter((block) => block.id !== id);
      next[index - 1] = merged;
      window.setTimeout(() => {
        const textarea = editorRef.current?.querySelector(`[data-block-id="${previous.id}"]`);
        textarea?.focus();
        if (textarea) textarea.setSelectionRange(previous.content.length, previous.content.length);
      }, 0);
      return next;
    });
  }, []);
  const deleteBlock = useCallback((id) => {
    const current = blocksRef.current;
    if (current.length <= 1) {
      setBlocks([]);
      setFocusedId(null);
      setTypeOpen(false);
      return;
    }
    const index = current.findIndex((block) => block.id === id);
    const focusTarget = current[index - 1] || current[index + 1];
    setBlocks(current.filter((block) => block.id !== id));
    window.setTimeout(() => {
      const textarea = editorRef.current?.querySelector(`[data-block-id="${focusTarget.id}"]`);
      textarea?.focus();
      if (textarea) textarea.setSelectionRange(textarea.value.length, textarea.value.length);
    }, 0);
    setTypeOpen(false);
  }, []);
  const navigateBlock = useCallback((id, direction, position) => {
    const current = blocksRef.current;
    const index = current.findIndex((block) => block.id === id);
    const target = current[direction === 'previous' ? index - 1 : index + 1];
    if (!target) return;
    window.setTimeout(() => {
      const textarea = editorRef.current?.querySelector(`[data-block-id="${target.id}"]`);
      textarea?.focus();
      if (!textarea) return;
      const offset = position === 'end' ? textarea.value.length : 0;
      textarea.setSelectionRange(offset, offset);
    }, 0);
  }, []);

  const addBlock = useCallback((type = 'p') => {
    const block = { id: newId(), type, content: type === 'table' ? emptyTable() : '', checked: false };
    setBlocks((current) => [...current, block]);
    window.setTimeout(() => {
      const target = editorRef.current?.querySelector(`[data-block-id="${block.id}"]`);
      (target?.matches('textarea') ? target : target?.querySelector('input'))?.focus();
    }, 0);
  }, []);

  const insertMarkdown = (before, after = '') => {
    const textarea = document.activeElement;
    if (!(textarea instanceof HTMLTextAreaElement) || !textarea.closest(`.${s.block}`)) return;
    const block = blocks.find((item) => item.id === focusedId);
    if (!block) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selection = block.content.slice(start, end);
    const content = `${block.content.slice(0, start)}${before}${selection || 'texto'}${after}${block.content.slice(end)}`;
    updateBlock({ ...block, content });
    window.requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(start + before.length, start + before.length + (selection || 'texto').length);
    });
  };

  const selectedLabel = useMemo(
    () => BLOCK_TYPES.find(([type]) => type === currentType)?.slice(1).join(' ') || '¶ Texto',
    [currentType],
  );
  const selectedTitleIcon = focusIconOptions.find(({ name }) => name === titleIcon);
  const SelectedTitleIcon = selectedTitleIcon?.Icon;

  return (
    <div className={s.page} ref={pageRef}>
      <header className={s.topBar} style={{ backgroundColor: headerColor }}>
        <div className={`${s.titleRow} ${s.topTitleRow}`}>
          <button
            type="button"
            className={s.titleIconButton}
            onClick={() => setTitleMenuOpen((open) => !open)}
            aria-label="Personalizar título"
            aria-expanded={titleMenuOpen}
          >
            {SelectedTitleIcon ? <SelectedTitleIcon size={18} weight="regular" /> : titleIcon || '+'}
          </button>
          <textarea
            ref={titleRef}
            className={`${s.title}${taskCompleted ? ` ${s.titleCompleted}` : ''}`}
            rows={1}
            spellCheck={false}
            value={title}
            style={{ color: '#f4f4f5' }}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="título da tarefa..."
            aria-label="Título da tarefa"
          />
        </div>
        <button
          type="button"
          className={`${s.save} ${s[`save${saveStatus[0].toUpperCase()}${saveStatus.slice(1)}`] || ''}`}
          onClick={persist}
          aria-label={`Status do salvamento: ${saveStatus === 'editing' ? 'editando' : saveStatus === 'saving' ? 'salvando' : saveStatus === 'saved' ? 'salvo' : saveStatus === 'error' ? 'erro ao salvar' : 'editar'}`}
        >
          {saveStatus === 'editing' ? 'editando...' : saveStatus === 'saving' ? 'salvando...' : saveStatus === 'saved' ? 'salvo' : saveStatus === 'error' ? 'erro ao salvar' : 'editar'}
        </button>
        <button type="button" className={s.close} onClick={handleBack} aria-label="Fechar editor">
          <CaretDown size={17} weight="regular" />
        </button>
      </header>

      <div className={s.metaBar}>
        <button
          type="button"
          className={`${s.taskCheck}${taskCompleted ? ` ${s.taskCheckDone}` : ''}`}
          onClick={onToggleCompleted}
          aria-label={taskCompleted ? 'Reabrir tarefa' : 'Concluir tarefa'}
          aria-pressed={taskCompleted}
        >
          {taskCompleted && <span className={s.taskCheckDot} aria-hidden="true" />}
        </button>
        {taskMeta.map((meta) => (
          <span
            key={`${meta.label}-${meta.variant}`}
            className={meta.kind === 'tag' ? s.tagMeta : s.meta}
            style={{ '--goal-color': META_COLORS[meta.variant] || META_COLORS.zinc }}
          >
            {meta.kind !== 'tag' && <span className={s.metaDot} aria-hidden="true" />}
            {meta.label}
          </span>
        ))}
        <button
          type="button"
          className={s.handleToggle}
          onClick={() => setHideHandles((hidden) => !hidden)}
          aria-pressed={hideHandles}
        >
          {hideHandles ? 'Mostrar seis pontos' : 'Ocultar seis pontos'}
        </button>
      </div>

      {titleMenuOpen && (
        <div className={s.titleMenu} role="dialog" aria-label="Personalizar título">
          <strong>cor</strong>
          <div className={s.colorOptions}>
            {focusColors.map(({ name, value: color }) => (
              <button
                type="button"
                key={color}
                className={s.colorOption}
                style={{ background: color }}
                aria-label={`Usar cor de cabeçalho ${name}`}
                aria-pressed={headerColor === color}
                onClick={() => setHeaderColor(color)}
              />
            ))}
          </div>
          <strong>ícone</strong>
          <div className={s.iconOptions}>
            <button
              type="button"
              className={`${s.iconOption}${!titleIcon ? ` ${s.iconOptionSelected}` : ''}`}
              onClick={() => setTitleIcon('')}
              aria-label="Remover ícone"
              aria-pressed={!titleIcon}
            >
              ∅
            </button>
            {focusIconOptions.map(({ name, label, Icon }) => (
              <button
                type="button"
                key={name}
                className={`${s.iconOption}${titleIcon === name ? ` ${s.iconOptionSelected}` : ''}`}
                onClick={() => setTitleIcon(name)}
                aria-label={`Usar ícone ${label}`}
                aria-pressed={titleIcon === name}
              >
                <Icon size={18} weight="regular" />
              </button>
            ))}
          </div>
        </div>
      )}

      {detailsOpen && (
        <section className={s.details} aria-label="Etiquetas e anexos">
          <strong>etiquetas</strong>
          <div className={s.chips}>
            {tags.map((tag) => (
              <button type="button" key={tag} className={s.chip} onClick={() => setTags(tags.filter((item) => item !== tag))} aria-label={`Remover etiqueta ${tag}`}>
                #{tag} <X size={10} aria-hidden="true" />
              </button>
            ))}
            <input
              className={s.detailInput}
              value={tagDraft}
              placeholder="nova etiqueta"
              enterKeyHint="done"
              onChange={(event) => setTagDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ',') {
                  event.preventDefault();
                  addTag();
                }
              }}
              onBlur={() => tagDraft.trim() && addTag()}
            />
          </div>
          <strong>anexos (links)</strong>
          <ul className={s.attachments}>
            {attachments.map((attachment) => (
              <li key={attachment.id}>
                <a href={attachment.url} target="_blank" rel="noopener noreferrer">{attachment.name}</a>
                <button type="button" onClick={() => setAttachments(attachments.filter((item) => item.id !== attachment.id))} aria-label={`Remover anexo ${attachment.name}`}>
                  <Trash size={14} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
          <div className={s.attachmentForm}>
            <input
              className={s.detailInput}
              value={attachmentDraft.name}
              placeholder="nome"
              onChange={(event) => setAttachmentDraft((draft) => ({ ...draft, name: event.target.value }))}
            />
            <input
              className={s.detailInput}
              value={attachmentDraft.url}
              placeholder="https://..."
              inputMode="url"
              autoCapitalize="none"
              onChange={(event) => setAttachmentDraft((draft) => ({ ...draft, url: event.target.value }))}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  addAttachment();
                }
              }}
            />
            <button type="button" onClick={addAttachment}>adicionar</button>
          </div>
        </section>
      )}

      <main className={s.editor} ref={editorRef}>
        {saveError && <p className={s.error} role="alert">{saveError}</p>}
        {blocks.map((block) => (
          <Block
            key={block.id}
            block={block}
            focused={focusedId === block.id}
            onFocus={setFocusedId}
            onOpenType={(id) => {
              const sameBlock = focusedId === id;
              setFocusedId(id);
              setTypeOpen((open) => sameBlock ? !open : true);
              setStyleBarOpen(true);
            }}
            onChange={updateBlock}
            onDelete={deleteBlock}
            onResetStyle={resetBlockStyle}
            onInsertAfter={insertBlockAfter}
            onMergePrevious={mergeWithPrevious}
            onNavigate={navigateBlock}
            hideHandle={hideHandles}
          />
        ))}
      </main>

      <button
        type="button"
        className={`${s.fab}${typeOpen ? ` ${s.fabTypeOpen}` : ''}`}
        onClick={() => addBlock()}
        aria-label="Adicionar bloco"
      >
        <Plus size={22} />
      </button>

      {!styleBarOpen && (
        <button
          type="button"
          className={s.styleFab}
          onClick={() => setStyleBarOpen(true)}
          aria-label="Abrir opções de estilo"
          aria-expanded={false}
        >
          <TextAa size={22} />
        </button>
      )}

      {styleBarOpen && (
        <div className={s.toolbar}>
          {typeOpen && (
            <div className={s.typePopup} role="listbox" aria-label="Tipo do bloco">
              <span className={s.formatLabel}>formatar</span>
              <div className={s.typeTextRow}>
                {[
                  ['h1', 'Título'],
                  ['h2', 'Cabeçalho'],
                  ['h3', 'Subtítulo'],
                  ['p', 'Corpo'],
                  ['code', 'Estilo fixo'],
                ].map(([type, label]) => (
                  <button
                    type="button"
                    key={type}
                    className={`${s.typeTextButton}${currentType === type ? ` ${s.typeSelected}` : ''}`}
                    onClick={() => {
                      if (focusedBlock) updateBlock({ ...focusedBlock, type });
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className={s.inlineFormatRow}>
                <button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => insertMarkdown('**', '**')} aria-label="Negrito"><b>B</b></button>
                <button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => insertMarkdown('*', '*')} aria-label="Itálico"><i>I</i></button>
                <button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => insertMarkdown('<u>', '</u>')} aria-label="Sublinhado"><u>U</u></button>
                <button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => insertMarkdown('~~', '~~')} aria-label="Tachado"><s>S</s></button>
              </div>
              {BLOCK_TYPES.filter(([type]) => !['p', 'h1', 'h2', 'h3', 'code'].includes(type)).map(([type, icon, label]) => (
                <button
                  type="button"
                  key={type}
                  className={currentType === type ? s.typeSelected : ''}
                  onClick={() => {
                    if (focusedBlock) updateBlock({ ...focusedBlock, type });
                  }}
                >
                  <b>{icon}</b>{label}
                </button>
              ))}
              <button
                type="button"
                className={s.typeDelete}
                onClick={() => {
                  if (focusedBlock) deleteBlock(focusedBlock.id);
                }}
              >
                <b><Trash size={14} /></b>Excluir bloco
              </button>
            </div>
          )}
          <div className={s.formatBar}>
            <button type="button" onClick={() => setTypeOpen((open) => !open)} aria-label={`Estilo: ${selectedLabel}`} aria-expanded={typeOpen}>
              <TextAa size={27} weight="regular" />
            </button>
            <button type="button" onClick={() => addBlock('check')} aria-label="Adicionar checklist">
              <ListChecks size={27} weight="regular" />
            </button>
            <button type="button" onClick={undo} disabled={!canUndo} aria-label="Desfazer">
              <ArrowCounterClockwise size={27} weight="regular" />
            </button>
            <button type="button" onClick={redo} disabled={!canRedo} aria-label="Refazer">
              <ArrowClockwise size={27} weight="regular" />
            </button>
            <button type="button" onClick={() => addBlock('table')} aria-label="Inserir tabela">
              <Table size={27} weight="regular" />
            </button>
            <button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => insertMarkdown('[', '](https://)')} aria-label="Inserir link">
              <LinkSimple size={27} weight="regular" />
            </button>
            <button type="button" onClick={() => setDetailsOpen((open) => !open)} aria-label="Etiquetas e anexos" aria-expanded={detailsOpen}>
              <Paperclip size={27} weight="regular" />
            </button>
            <button type="button" onClick={() => setStyleBarOpen(false)} aria-label="Fechar barra de estilos">
              <X size={27} weight="regular" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
