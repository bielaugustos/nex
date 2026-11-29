import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowClockwise, ArrowCounterClockwise, ArrowDown, ArrowUp, CaretDown, DotsSixVertical, DotsThree,
  LinkSimple, ListChecks, Minus, Paperclip, Plus, Prohibit, Table, TextAa, TextAlignCenter, TextAlignJustify,
  TextAlignLeft, TextAlignRight, TextIndent, TextOutdent, Trash, X,
} from '@phosphor-icons/react';
import s from './MarkdownEditor.module.css';
import { focusColors } from './focusColors.js';
import { focusIconOptions } from './focusIcons.js';
import { parseInline, isSafeUrl } from '../lib/inlineMarkdown.js';
import { emptyTable, isTableBlock, isTableLine, parseTable, serializeTable } from '../lib/markdownTable.js';
import {
  NOTE_BLOCK_MAX_INDENT, NOTE_FONT_SIZES, NOTE_TABLE_MAX_COLUMNS, NOTE_TABLE_MAX_ROW_HEIGHT,
  NOTE_TABLE_MIN_COLUMN_WIDTH, NOTE_TABLE_MIN_ROW_HEIGHT, normalizeAttachments, normalizeNoteBlockStyles,
  normalizeTags,
} from '../models/plan.js';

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
const TEXT_STYLE_TYPES = new Set(['p', 'h1', 'h2', 'h3', 'code']);
const MARKER_BLOCK_TYPES = new Set(['bullet', 'check']);
const ALIGNMENT_OPTIONS = [
  { value: 'left', label: 'Esquerda', Icon: TextAlignLeft },
  { value: 'center', label: 'Centro', Icon: TextAlignCenter },
  { value: 'right', label: 'Direita', Icon: TextAlignRight },
  { value: 'justify', label: 'Justificar', Icon: TextAlignJustify },
];
const BLOCK_FONT_SIZES = { p: 10, h1: 28, h2: 22, h3: 20, bullet: 18, check: 18, quote: 10, code: 14, table: 18 };
const MAX_TABLE_COLUMNS = NOTE_TABLE_MAX_COLUMNS;
const BLOCK_FONT_FAMILIES = [
  { value: 'roboto', label: 'Roboto', css: 'Roboto, Arial, sans-serif' },
  { value: 'dm-sans', label: 'DM Sans', css: '"DM Sans", sans-serif' },
  { value: 'arial', label: 'Arial', css: 'Arial, Helvetica, sans-serif' },
  { value: 'fira-code', label: 'Fira Code', css: '"Fira Code", monospace' },
  { value: 'ios', label: 'Sistema iOS', css: '-apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif' },
];
const BLOCK_FONT_FAMILY_MAP = Object.fromEntries(BLOCK_FONT_FAMILIES.map(({ value, css }) => [value, css]));
const backgroundColorWithOpacity = (color, opacity) => {
  if (opacity === 100) return color;
  const channels = [1, 3, 5].map((start) => Number.parseInt(color.slice(start, start + 2), 16));
  return `rgba(${channels.join(', ')}, ${opacity / 100})`;
};

const BLOCK_TEXT_COLORS = [
  { name: 'Preto', value: '#000000' },
  { name: 'Branco', value: '#f4f4f5' },
  { name: 'Cinza claro', value: '#d4d4d8' },
  { name: 'Cinza', value: '#a1a1aa' },
  ...focusColors,
];
const BLOCK_BACKGROUND_COLORS = [
  { name: 'Preto', value: '#000000' },
  ...focusColors,
  { name: 'Grafite', value: '#27272a' },
  { name: 'Laranja escuro', value: '#3f2a1e' },
  { name: 'Roxo escuro', value: '#2d2443' },
  { name: 'Verde escuro', value: '#19312a' },
  { name: 'Azul escuro', value: '#1d3040' },
  { name: 'Vermelho escuro', value: '#3a2225' },
  { name: 'Amarelo escuro', value: '#3a321b' },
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

const HEADER_COLORS = [
  { name: 'Dourado', value: '#8d6a1a' },
  { name: 'Esmeralda', value: '#0e6148' },
  { name: 'Rubi', value: '#7b1f37' },
  { name: 'Topázio', value: '#96551b' },
  { name: 'Safira', value: '#244879' },
  { name: 'Ametista', value: '#5d3d86' },
  { name: 'Turquesa', value: '#126b75' },
  { name: 'Opala', value: '#536f78' },
];

const newId = () => `markdown-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const decodeLineBreaks = (value) => String(value).replace(/<br\s*\/?>/gi, '\n');

export function markdownToBlocks(markdown = '', savedStyles = []) {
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
    if (/^(?:---+|___+|\*\*\*+)$/.test(trimmed)) {
      blocks.push({ id: newId(), type: 'divider', content: '---', checked: false });
      continue;
    }
    if (/^[-*•](?:\s+.*)?$/.test(trimmed)) {
      blocks.push({ id: newId(), type: 'bullet', content: decodeLineBreaks(trimmed.replace(/^[-*•]\s*/, '')), checked: false });
      continue;
    }
    if (/^\[[ xX]\](?:\s+.*)?$/.test(trimmed)) {
      blocks.push({ id: newId(), type: 'check', content: decodeLineBreaks(trimmed.replace(/^\[[ xX]\]\s*/, '')), checked: /^\[[xX]\]/.test(trimmed) });
      continue;
    }
    if (/^###(?:\s+.*)?$/.test(trimmed)) {
      blocks.push({ id: newId(), type: 'h3', content: decodeLineBreaks(trimmed.replace(/^###\s*/, '')), checked: false });
      continue;
    }
    if (/^##(?:\s+.*)?$/.test(trimmed)) {
      blocks.push({ id: newId(), type: 'h2', content: decodeLineBreaks(trimmed.replace(/^##\s*/, '')), checked: false });
      continue;
    }
    if (/^#(?:\s+.*)?$/.test(trimmed)) {
      blocks.push({ id: newId(), type: 'h1', content: decodeLineBreaks(trimmed.replace(/^#\s*/, '')), checked: false });
      continue;
    }
    if (/^>(?:\s?.*)?$/.test(trimmed)) {
      blocks.push({ id: newId(), type: 'quote', content: decodeLineBreaks(trimmed.replace(/^>\s?/, '')), checked: false });
      continue;
    }
    blocks.push({ id: newId(), type: 'p', content: decodeLineBreaks(line), checked: false });
  }
  if (codeLines) blocks.push({ id: newId(), type: 'code', content: codeLines.join('\n'), checked: false });
  const result = blocks.length ? blocks : [{ id: newId(), type: 'p', content: '', checked: false }];
  const styles = normalizeNoteBlockStyles(savedStyles);
  return result.map((block, index) => {
    const style = styles[index];
    if (!style || style.type !== block.type || style.content !== block.content) return block;
    return {
      ...block,
      ...(style.textColor ? { textColor: style.textColor } : {}),
      ...(style.backgroundColor ? { backgroundColor: style.backgroundColor } : {}),
      ...(style.backgroundColorOpacity !== undefined ? { backgroundColorOpacity: style.backgroundColorOpacity } : {}),
      ...(style.textStyle ? { textStyle: style.textStyle } : {}),
      ...(style.textAlign ? { textAlign: style.textAlign } : {}),
      ...(style.indent ? { indent: style.indent } : {}),
      ...(style.fontSize ? { fontSize: style.fontSize } : {}),
      ...(style.fontFamily ? { fontFamily: style.fontFamily } : {}),
      ...(style.columnWidths ? { columnWidths: style.columnWidths } : {}),
      ...(style.rowHeights ? { rowHeights: style.rowHeights } : {}),
    };
  });
}

export function blocksToNoteBlockStyles(blocks = []) {
  const markdown = blocksToMarkdown(blocks).trim();
  const persistedBlocks = markdownToBlocks(markdown);
  let first = 0;
  let last = blocks.length;
  while (first < last - 1 && !blocksToMarkdown([blocks[first]]).trim()) first += 1;
  while (last > first + 1 && !blocksToMarkdown([blocks[last - 1]]).trim()) last -= 1;

  const sourceBlocks = [];
  blocks.slice(first, last).forEach((source) => {
    markdownToBlocks(blocksToMarkdown([source])).forEach((parsed) => {
      sourceBlocks.push({ ...parsed, source });
    });
  });

  let cursor = 0;
  return persistedBlocks.map((block) => {
    let sourceIndex = sourceBlocks.findIndex((source, index) => index >= cursor
      && source.type === block.type && source.content === block.content);
    if (sourceIndex < 0) {
      sourceIndex = sourceBlocks.findIndex((source, index) => index >= cursor && source.type === block.type);
    }
    const source = sourceIndex >= 0 ? sourceBlocks[sourceIndex].source : null;
    if (sourceIndex >= 0) cursor = sourceIndex + 1;
    return {
      type: block.type,
      content: block.content,
      ...(source?.textColor ? { textColor: source.textColor } : {}),
      ...(source?.backgroundColor ? { backgroundColor: source.backgroundColor } : {}),
      ...(source?.backgroundColorOpacity !== undefined ? { backgroundColorOpacity: source.backgroundColorOpacity } : {}),
      ...(source?.textStyle ? { textStyle: source.textStyle } : {}),
      ...(source?.textAlign ? { textAlign: source.textAlign } : {}),
      ...(source?.indent ? { indent: source.indent } : {}),
      ...(source?.fontSize ? { fontSize: source.fontSize } : {}),
      ...(source?.fontFamily ? { fontFamily: source.fontFamily } : {}),
      ...(source?.columnWidths ? { columnWidths: source.columnWidths } : {}),
      ...(source?.rowHeights ? { rowHeights: source.rowHeights } : {}),
    };
  });
}

export function blocksToMarkdown(blocks = []) {
  return blocks.map((block) => {
    const rawContent = String(block.content || '');
    const content = block.type === 'code' || block.type === 'table'
      ? rawContent
      : rawContent.replace(/\n/g, '<br>');
    if (block.type === 'h1') return `# ${content}`.trimEnd();
    if (block.type === 'h2') return `## ${content}`.trimEnd();
    if (block.type === 'h3') return `### ${content}`.trimEnd();
    if (block.type === 'bullet') return `- ${content}`.trimEnd();
    if (block.type === 'check') return `[${block.checked ? 'x' : ' '}] ${content}`.trimEnd();
    if (block.type === 'quote') return `> ${content}`.trimEnd();
    if (block.type === 'code') return `\`\`\`\n${content}\n\`\`\``;
    if (block.type === 'table') return content;
    if (block.type === 'divider') return '---';
    return content;
  }).join('\n');
}

const escapeHtml = (value) => String(value)
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;')
  .replaceAll("'", '&#39;');

function tokensToHtml(tokens) {
  return tokens.map((token) => {
    if (token.type === 'text') return escapeHtml(token.text);
    if (token.type === 'lineBreak') return '\n';
    if (token.type === 'code') return `<code class="${s.inlineCode}">${escapeHtml(token.text)}</code>`;
    const children = token.children ? tokensToHtml(token.children) : '';
    if (token.type === 'boldItalic') return `<strong><em>${children}</em></strong>`;
    if (token.type === 'bold') return `<strong>${children}</strong>`;
    if (token.type === 'italic') return `<em>${children}</em>`;
    if (token.type === 'strike') return `<s>${children}</s>`;
    if (token.type === 'underline') return `<u>${children}</u>`;
    return `<a class="${s.inlineLink}" href="${escapeHtml(token.href)}">${children}</a>`;
  }).join('');
}

function markdownToEditableHtml(markdown) {
  return tokensToHtml(parseInline(markdown));
}

function getInlineText(tokens) {
  return tokens.map((token) => (
    token.type === 'lineBreak' ? '\n' : token.children ? getInlineText(token.children) : token.text || ''
  )).join('');
}

function markdownTextLength(markdown) {
  return getInlineText(parseInline(markdown)).length;
}

function serializeEditableNode(node) {
  if (node.nodeType === Node.TEXT_NODE) return node.nodeValue || '';
  if (!(node instanceof Element)) return '';
  const tag = node.tagName.toLowerCase();
  if (tag === 'br') return '\n';
  const children = [...node.childNodes].map(serializeEditableNode).join('');
  if (tag === 'strong' || tag === 'b') return `**${children}**`;
  if (tag === 'em' || tag === 'i') return `*${children}*`;
  if (tag === 'u') return `<u>${children}</u>`;
  if (['s', 'strike', 'del'].includes(tag)) return `~~${children}~~`;
  if (tag === 'code') return `\`${children}\``;
  if (tag === 'a') {
    const href = node.getAttribute('href') || '';
    return isSafeUrl(href) ? `[${children}](${href})` : children;
  }
  if (tag === 'div' || tag === 'p') return `${children}\n`;
  if (tag === 'span') {
    let result = children;
    if (node.style.textDecorationLine.includes('underline')) result = `<u>${result}</u>`;
    if (node.style.textDecorationLine.includes('line-through')) result = `~~${result}~~`;
    if (node.style.fontStyle === 'italic') result = `*${result}*`;
    if (node.style.fontWeight === 'bold' || Number(node.style.fontWeight) >= 600) result = `**${result}**`;
    return result;
  }
  return children;
}

function serializeEditableContent(element) {
  return [...element.childNodes].map(serializeEditableNode).join('');
}

function getEditableSelection(element) {
  const selection = window.getSelection();
  if (!selection?.rangeCount) return { start: 0, end: 0 };
  const range = selection.getRangeAt(0);
  if (!element.contains(range.startContainer) || !element.contains(range.endContainer)) return { start: 0, end: 0 };
  const prefix = range.cloneRange();
  prefix.selectNodeContents(element);
  prefix.setEnd(range.startContainer, range.startOffset);
  const start = prefix.toString().length;
  return { start, end: start + range.toString().length };
}

function setEditableSelection(element, start, end = start) {
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  let startPoint = [element, 0];
  let endPoint = [element, 0];
  let offset = 0;
  for (const node of nodes) {
    const nextOffset = offset + node.nodeValue.length;
    if (start >= offset && start <= nextOffset) startPoint = [node, start - offset];
    if (end >= offset && end <= nextOffset) {
      endPoint = [node, end - offset];
      break;
    }
    offset = nextOffset;
    endPoint = [node, node.nodeValue.length];
  }
  const range = document.createRange();
  range.setStart(...startPoint);
  range.setEnd(...endPoint);
  const selection = window.getSelection();
  selection.removeAllRanges();
  selection.addRange(range);
}

function applyInlineCommand(element, command, value) {
  const selection = window.getSelection();
  if (!selection?.rangeCount) return;
  let range = selection.getRangeAt(0);
  if (!element.contains(range.startContainer) || !element.contains(range.endContainer)) return;
  if (range.collapsed) {
    if (typeof document.execCommand === 'function') {
      try {
        document.execCommand(command, false, value);
      } catch {
        return;
      }
    }
    return;
  }
  const originalSelection = getEditableSelection(element);
  const before = serializeEditableContent(element);
  if (typeof document.execCommand === 'function') {
    try {
      document.execCommand(command, false, value);
    } catch {
      // Use the DOM fallback when the native editor command is unavailable.
    }
  }
  if (serializeEditableContent(element) === before) {
    setEditableSelection(element, originalSelection.start, originalSelection.end);
    range = selection.getRangeAt(0);
    const tags = { bold: 'strong', italic: 'em', underline: 'u', strikeThrough: 's', createLink: 'a' };
    const wrapper = document.createElement(tags[command] || 'span');
    if (command === 'createLink') wrapper.setAttribute('href', value);
    wrapper.appendChild(range.extractContents());
    range.insertNode(wrapper);
    const formattedRange = document.createRange();
    formattedRange.selectNodeContents(wrapper);
    selection.removeAllRanges();
    selection.addRange(formattedRange);
  }
}

const EMPTY_INLINE_FORMAT_STATE = Object.freeze({
  bold: false,
  italic: false,
  underline: false,
  strikeThrough: false,
});
const INLINE_FORMAT_SELECTORS = Object.freeze({
  bold: 'strong,b',
  italic: 'em,i',
  underline: 'u',
  strikeThrough: 's,del,strike',
});

function getInlineFormatState(element) {
  const selection = window.getSelection();
  if (!selection?.rangeCount) return EMPTY_INLINE_FORMAT_STATE;
  const range = selection.getRangeAt(0);
  if (!element.contains(range.startContainer) || !element.contains(range.endContainer)) {
    return EMPTY_INLINE_FORMAT_STATE;
  }
  const hasFormatAncestor = (node, selector) => {
    const ancestor = node instanceof Element ? node : node.parentElement;
    return Boolean(ancestor?.closest(selector));
  };
  const next = {};

  for (const [format, selector] of Object.entries(INLINE_FORMAT_SELECTORS)) {
    if (range.collapsed) {
      let active = hasFormatAncestor(range.startContainer, selector);
      if (!active && typeof document.queryCommandState === 'function') {
        try {
          active = document.queryCommandState(format);
        } catch {
          active = false;
        }
      }
      next[format] = active;
      continue;
    }

    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    let node = walker.nextNode();
    let hasSelectedText = false;
    let allSelectedTextHasFormat = true;
    while (node) {
      if (node.textContent && range.intersectsNode(node)) {
        hasSelectedText = true;
        if (!hasFormatAncestor(node, selector)) allSelectedTextHasFormat = false;
      }
      node = walker.nextNode();
    }
    next[format] = hasSelectedText && allSelectedTextHasFormat;
  }

  return next;
}

function insertEditableText(element, text) {
  const selection = window.getSelection();
  const range = selection?.rangeCount ? selection.getRangeAt(0) : document.createRange();
  if (!element.contains(range.startContainer) || !element.contains(range.endContainer)) {
    range.selectNodeContents(element);
    range.collapse(false);
  }
  range.deleteContents();
  const textNode = document.createTextNode(text);
  range.insertNode(textNode);
  range.setStartAfter(textNode);
  range.collapse(true);
  selection.removeAllRanges();
  selection.addRange(range);
}

function getTableColumnWidths(count, widths) {
  const source = Array.isArray(widths)
    && widths.length === count
    && widths.every((value) => Number.isFinite(value) && value > 0)
    ? widths
    : Array(count).fill(1);
  const result = Array(count).fill(null);
  let pending = source.map((_, index) => index);
  let remaining = 100;

  while (pending.length) {
    const total = pending.reduce((sum, index) => sum + source[index], 0);
    const tooNarrow = pending.filter((index) => (source[index] / total) * remaining < NOTE_TABLE_MIN_COLUMN_WIDTH);
    if (!tooNarrow.length) {
      pending.forEach((index) => { result[index] = (source[index] / total) * remaining; });
      break;
    }
    tooNarrow.forEach((index) => {
      result[index] = NOTE_TABLE_MIN_COLUMN_WIDTH;
      remaining -= NOTE_TABLE_MIN_COLUMN_WIDTH;
    });
    pending = pending.filter((index) => !tooNarrow.includes(index));
  }
  return result;
}

function getTableRowHeights(count, heights) {
  return Array.from({ length: count }, (_, index) => {
    const height = heights?.[index];
    return Number.isFinite(height)
      ? Math.min(NOTE_TABLE_MAX_ROW_HEIGHT, Math.max(NOTE_TABLE_MIN_ROW_HEIGHT, height))
      : NOTE_TABLE_MIN_ROW_HEIGHT;
  });
}

function TableBlock({ block, onFocus, onChange }) {
  const rows = useMemo(() => parseTable(block.content), [block.content]);
  const width = rows[0].length;
  const tableRef = useRef(null);
  const resizeStateRef = useRef(null);
  const resizeDraftRef = useRef(null);
  const [resizeDraft, setResizeDraft] = useState(null);
  const columnWidths = getTableColumnWidths(width, block.columnWidths);
  const rowHeights = getTableRowHeights(rows.length, block.rowHeights);
  const visibleColumnWidths = resizeDraft?.type === 'column' ? resizeDraft.values : columnWidths;
  const visibleRowHeights = resizeDraft?.type === 'row' ? resizeDraft.values : rowHeights;
  const update = (next, styleChanges = {}) => onChange({ ...block, content: serializeTable(next), ...styleChanges });
  const canAddColumn = width < MAX_TABLE_COLUMNS;
  const cellStyle = {
    fontSize: `${block.fontSize ?? BLOCK_FONT_SIZES.table}px`,
    fontFamily: BLOCK_FONT_FAMILY_MAP[block.fontFamily || 'dm-sans'],
    textAlign: block.textAlign || 'left',
    ...(block.textColor ? { color: block.textColor } : {}),
  };
  const tableStyle = block.backgroundColor
    ? { background: backgroundColorWithOpacity(block.backgroundColor, block.backgroundColorOpacity ?? 100) }
    : undefined;
  const beginResize = (event, type, index) => {
    event.preventDefault();
    event.stopPropagation();
    onFocus(block.id);
    event.currentTarget.setPointerCapture?.(event.pointerId);
    const isColumn = type === 'column';
    const values = isColumn ? [...columnWidths] : [...rowHeights];
    if (!isColumn) {
      const currentHeight = event.currentTarget.closest('tr')?.getBoundingClientRect().height || NOTE_TABLE_MIN_ROW_HEIGHT;
      values[index] = Math.min(NOTE_TABLE_MAX_ROW_HEIGHT, Math.max(values[index], currentHeight));
    }
    resizeStateRef.current = {
      pointerId: event.pointerId,
      type,
      index,
      startCoordinate: isColumn ? event.clientX : event.clientY,
      startValues: values,
      tableWidth: Math.max(1, tableRef.current?.getBoundingClientRect().width || 1),
    };
  };
  const moveResize = (event) => {
    const resize = resizeStateRef.current;
    if (!resize || event.pointerId !== resize.pointerId) return;
    const isColumn = resize.type === 'column';
    const coordinate = isColumn ? event.clientX : event.clientY;
    const delta = isColumn
      ? ((coordinate - resize.startCoordinate) / resize.tableWidth) * 100
      : coordinate - resize.startCoordinate;
    const values = [...resize.startValues];
    if (isColumn) {
      const left = values[resize.index];
      const right = values[resize.index + 1];
      const adjusted = Math.max(
        NOTE_TABLE_MIN_COLUMN_WIDTH - left,
        Math.min(right - NOTE_TABLE_MIN_COLUMN_WIDTH, delta),
      );
      values[resize.index] = left + adjusted;
      values[resize.index + 1] = right - adjusted;
    } else {
      values[resize.index] = Math.min(
        NOTE_TABLE_MAX_ROW_HEIGHT,
        Math.max(NOTE_TABLE_MIN_ROW_HEIGHT, values[resize.index] + delta),
      );
    }
    const draft = { type: resize.type, values };
    resizeDraftRef.current = draft;
    setResizeDraft(draft);
  };
  const finishResize = (event) => {
    const resize = resizeStateRef.current;
    if (!resize || event.pointerId !== resize.pointerId) return;
    const draft = resizeDraftRef.current;
    if (draft?.type === resize.type) {
      const styleKey = resize.type === 'column' ? 'columnWidths' : 'rowHeights';
      onChange({ ...block, [styleKey]: draft.values });
    }
    resizeStateRef.current = null;
    resizeDraftRef.current = null;
    setResizeDraft(null);
  };
  const cancelResize = (event) => {
    if (resizeStateRef.current?.pointerId !== event.pointerId) return;
    resizeStateRef.current = null;
    resizeDraftRef.current = null;
    setResizeDraft(null);
  };
  const resizeWithKeyboard = (event, type, index) => {
    const isColumn = type === 'column';
    const delta = isColumn
      ? (event.key === 'ArrowRight' ? 2 : event.key === 'ArrowLeft' ? -2 : 0)
      : (event.key === 'ArrowDown' ? 8 : event.key === 'ArrowUp' ? -8 : 0);
    if (!delta) return;
    event.preventDefault();
    if (isColumn) {
      const values = [...columnWidths];
      const left = values[index];
      const right = values[index + 1];
      const adjusted = Math.max(
        NOTE_TABLE_MIN_COLUMN_WIDTH - left,
        Math.min(right - NOTE_TABLE_MIN_COLUMN_WIDTH, delta),
      );
      values[index] = left + adjusted;
      values[index + 1] = right - adjusted;
      onChange({ ...block, columnWidths: values });
    } else {
      const values = [...rowHeights];
      values[index] = Math.min(
        NOTE_TABLE_MAX_ROW_HEIGHT,
        Math.max(NOTE_TABLE_MIN_ROW_HEIGHT, values[index] + delta),
      );
      onChange({ ...block, rowHeights: values });
    }
  };
  const resizeHandle = (type, index, value) => {
    const isColumn = type === 'column';
    return (
      <div
        className={isColumn ? s.columnResizeHandle : s.rowResizeHandle}
        role="separator"
        tabIndex={0}
        aria-orientation={isColumn ? 'vertical' : 'horizontal'}
        aria-label={isColumn ? `Ajustar largura entre colunas ${index + 1} e ${index + 2}` : `Ajustar altura da linha ${index + 1}`}
        aria-valuemin={isColumn ? NOTE_TABLE_MIN_COLUMN_WIDTH : NOTE_TABLE_MIN_ROW_HEIGHT}
        aria-valuemax={isColumn ? 100 : NOTE_TABLE_MAX_ROW_HEIGHT}
        aria-valuenow={Math.round(value)}
        aria-valuetext={isColumn ? `${Math.round(value)}%` : `${Math.round(value)}px`}
        onPointerDown={(event) => beginResize(event, type, index)}
        onPointerMove={moveResize}
        onPointerUp={finishResize}
        onPointerCancel={cancelResize}
        onKeyDown={(event) => resizeWithKeyboard(event, type, index)}
      />
    );
  };
  return (
    <div className={s.tableWrap} data-block-id={block.id} style={tableStyle} onFocusCapture={() => onFocus(block.id)}>
      <div className={s.tableScroll}>
        <table className={s.table} ref={tableRef}>
          <colgroup>
            {visibleColumnWidths.map((columnWidth, columnIndex) => (
              <col key={columnIndex} style={{ width: `${columnWidth}%` }} />
            ))}
          </colgroup>
          <tbody>
            {rows.map((row, r) => (
              <tr key={r} style={{ height: `${visibleRowHeights[r]}px` }}>
                {row.map((cell, c) => (
                  <td key={c}>
                    <input
                      className={`${s.cell}${r === 0 ? ` ${s.cellHead}` : ''}`}
                      value={cell}
                      spellCheck={false}
                      style={cellStyle}
                      aria-label={`Linha ${r + 1}, coluna ${c + 1}`}
                      onChange={(event) => update(rows.map((current, ri) => (ri === r
                        ? current.map((value, ci) => (ci === c ? event.target.value : value))
                        : current)))}
                    />
                    {r === 0 && c < width - 1 && resizeHandle('column', c, visibleColumnWidths[c])}
                    {c === width - 1 && resizeHandle('row', r, visibleRowHeights[r])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className={s.tableActions}>
        <button
          type="button"
          aria-label="Adicionar linha"
          onClick={() => update(
            [...rows, Array(width).fill('')],
            Array.isArray(block.rowHeights) ? { rowHeights: [...rowHeights, NOTE_TABLE_MIN_ROW_HEIGHT] } : {},
          )}
        >
          <span className={s.moreActionIcon} aria-hidden="true"><span>+</span></span><span>linha</span>
        </button>
        <button
          type="button"
          aria-label="Adicionar coluna"
          disabled={!canAddColumn}
          onClick={() => canAddColumn && update(
            rows.map((row) => [...row, '']),
            {
              columnWidths: [
                ...columnWidths.map((columnWidth) => columnWidth * (width / (width + 1))),
                100 / (width + 1),
              ],
            },
          )}
        >
          <span className={s.moreActionIcon} aria-hidden="true"><span>+</span></span><span>coluna</span>
        </button>
        <button
          type="button"
          aria-label="Remover linha"
          disabled={rows.length <= 2}
          onClick={() => update(
            rows.slice(0, -1),
            Array.isArray(block.rowHeights) ? { rowHeights: rowHeights.slice(0, -1) } : {},
          )}
        >
          <span className={s.moreActionIcon} aria-hidden="true"><span>−</span></span><span>linha</span>
        </button>
        <button
          type="button"
          aria-label="Remover coluna"
          disabled={width <= 1}
          onClick={() => update(
            rows.map((row) => row.slice(0, -1)),
            { columnWidths: getTableColumnWidths(width - 1, columnWidths.slice(0, -1)) },
          )}
        >
          <span className={s.moreActionIcon} aria-hidden="true"><span>−</span></span><span>coluna</span>
        </button>
      </div>
    </div>
  );
}

function Block({ block, focused, styleMenuOpen, onFocus, onOpenType, onSelectionChange, onChange, onDelete, onResetStyle, onInsertAfter, onMergePrevious, onNavigate, hideHandle }) {
  const ref = useRef(null);
  const renderedContentRef = useRef(null);
  useLayoutEffect(() => {
    if (!ref.current) return;
    if (renderedContentRef.current !== block.content) {
      ref.current.innerHTML = markdownToEditableHtml(block.content);
      renderedContentRef.current = block.content;
    }
    ref.current.style.height = 'auto';
    ref.current.style.height = `${ref.current.scrollHeight}px`;
  }, [block.content, block.fontFamily, block.fontSize, block.textStyle, block.type]);

  const textStyleType = MARKER_BLOCK_TYPES.has(block.type) ? block.textStyle || block.type : block.type;
  const blockFontType = MARKER_BLOCK_TYPES.has(block.type) && !block.textStyle ? block.type : textStyleType;
  const blockFontSize = block.fontSize ?? BLOCK_FONT_SIZES[blockFontType] ?? BLOCK_FONT_SIZES.p;
  const blockLineHeight = textStyleType === 'h1' ? 1.25 : ['h2', 'h3'].includes(textStyleType) ? 1.3 : 1.4;
  const blockFontFamily = BLOCK_FONT_FAMILY_MAP[block.fontFamily || (textStyleType === 'code' ? 'fira-code' : 'dm-sans')];
  const textStyle = {
    fontSize: `${blockFontSize}px`,
    fontFamily: blockFontFamily,
    textAlign: block.textAlign || 'left',
    '--block-font-size': `${blockFontSize}px`,
    ...(textStyleType === 'h1' ? { fontWeight: 700, lineHeight: blockLineHeight, color: '#f4f4f5' } : {}),
    ...(textStyleType === 'h2' || textStyleType === 'h3' ? {
      fontWeight: textStyleType === 'h2' ? 700 : 600,
      lineHeight: blockLineHeight,
      color: '#f4f4f5',
    } : {}),
    ...(textStyleType === 'code' ? { color: '#fa9b68' } : {}),
    ...(block.textColor ? { color: block.textColor } : {}),
  };

  return (
    <div
      className={`${s.block} ${s[`block${block.type}`] || ''}${focused ? ` ${s.focused}` : ''}${focused && hideHandle ? ` ${s.focusedWithoutHandle}` : ''}${block.type === 'check' && block.checked ? ` ${s.checked}` : ''}${block.content.includes('\n') ? ` ${s.multiline}` : ''}`}
      data-block-type={block.type}
      data-has-text-color={block.textColor ? 'true' : undefined}
      style={{
        '--block-line-center': `${(blockFontSize * blockLineHeight) / 2}px`,
        marginLeft: `${(block.indent || 0) * 24}px`,
        ...(block.backgroundColor ? {
          backgroundColor: backgroundColorWithOpacity(block.backgroundColor, block.backgroundColorOpacity ?? 100),
        } : {}),
      }}
    >
      <button
        type="button"
        className={`${s.handle}${hideHandle ? ` ${s.handleHidden}` : ''}`}
        aria-label={`Estilizar bloco: ${block.content || 'bloco vazio'}`}
        title="Estilizar este bloco"
        aria-expanded={styleMenuOpen}
        aria-controls={styleMenuOpen ? 'block-style-menu' : undefined}
        onClick={() => {
          onFocus(block.id, true);
          onOpenType(block.id);
        }}
      >
        <DotsSixVertical size={16} aria-hidden="true" />
      </button>
      {block.type === 'bullet' && <span className={s.bullet} aria-hidden="true" />}
      {block.type === 'check' && (
        <button
          type="button"
          className={`nexo-planner-check ${s.editorTaskCheck}${block.checked ? ' is-completed' : ''}`}
          aria-label={block.checked ? 'Desmarcar item' : 'Marcar item'}
          aria-pressed={block.checked}
          onClick={() => onChange({ ...block, checked: !block.checked })}
        >
          {block.checked && <span className="nexo-planner-check-dot" aria-hidden="true" />}
        </button>
      )}
      {block.type === 'divider' ? (
        <div className={s.divider} role="separator" aria-label="Separador entre blocos" />
      ) : block.type === 'table' ? (
        <TableBlock block={block} onFocus={onFocus} onChange={onChange} />
      ) : (
      <div className={s.field}>
      <div
        ref={ref}
        className={s.input}
        data-block-id={block.id}
        contentEditable="true"
        suppressContentEditableWarning
        role="textbox"
        aria-multiline="true"
        aria-label={block.type === 'code' ? 'Bloco de código' : 'Bloco de texto'}
        data-placeholder={block.type === 'code' ? 'código...' : 'escreva algo...'}
        spellCheck={false}
        style={textStyle}
        onFocus={(event) => {
          onFocus(block.id);
          const selection = getEditableSelection(event.currentTarget);
          onSelectionChange(block.id, selection.start, selection.end);
        }}
        onClick={(event) => {
          if (event.target instanceof Element && event.target.closest('a')) event.preventDefault();
        }}
        onMouseUp={(event) => {
          const selection = getEditableSelection(event.currentTarget);
          onSelectionChange(block.id, selection.start, selection.end);
        }}
        onKeyUp={(event) => {
          const selection = getEditableSelection(event.currentTarget);
          onSelectionChange(block.id, selection.start, selection.end);
        }}
        onKeyDown={(event) => {
          const value = event.currentTarget.textContent || '';
          const selection = getEditableSelection(event.currentTarget);
          const { start, end } = selection;
          const atStart = start === 0 && end === 0;
          const empty = !value;
          const allSelected = start === 0
            && end === value.length
            && value.length > 0;
          if (event.key === 'Enter') {
            event.preventDefault();
            if (!event.shiftKey && empty) onInsertAfter(block.id, start);
            else {
              insertEditableText(event.currentTarget, '\n');
              event.currentTarget.dispatchEvent(new Event('input', { bubbles: true }));
            }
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
          } else if (event.key === 'ArrowRight' && start === value.length && end === value.length) {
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
        onInput={(event) => {
          const content = serializeEditableContent(event.currentTarget);
          const selection = getEditableSelection(event.currentTarget);
          renderedContentRef.current = content;
          onSelectionChange(block.id, selection.start, selection.end);
          onChange({ ...block, content });
        }}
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
  initialNoteBlockStyles = [],
  initialHeaderColor = '#09090b',
  initialTitleIcon = '',
  initialTags = [],
  initialAttachments = [],
  taskCompleted = false,
  documentMode = false,
  titleAriaLabel = null,
  onDraftChange = () => {},
  onToggleCompleted = () => {},
  onBack = () => {},
  onSave = () => {},
}) {
  const [blocks, setBlocks] = useState(() => markdownToBlocks(initialNotes, initialNoteBlockStyles));
  const [title, setTitle] = useState(taskTitle);
  const [headerColor, setHeaderColor] = useState(() => initialHeaderColor || '#09090b');
  const [titleIcon, setTitleIcon] = useState(() => initialTitleIcon || '');
  const [titleMenuOpen, setTitleMenuOpen] = useState(false);
  const [focusedId, setFocusedId] = useState(null);
  const [inlineFormatState, setInlineFormatState] = useState(EMPTY_INLINE_FORMAT_STATE);
  const selectionRef = useRef(null);
  const toolbarPointerDownRef = useRef(false);
  const [tags, setTags] = useState(() => normalizeTags(initialTags));
  const [attachments, setAttachments] = useState(() => normalizeAttachments(initialAttachments));
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [tagDraft, setTagDraft] = useState('');
  const [attachmentDraft, setAttachmentDraft] = useState({ name: '', url: '' });
  const [historyVersion, setHistoryVersion] = useState(0);
  const [typeOpen, setTypeOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [hideHandles, setHideHandles] = useState(false);
  const [styleBarOpen, setStyleBarOpen] = useState(false);
  const [toolbarClosing, setToolbarClosing] = useState(false);
  const [saveError, setSaveError] = useState('');
  const toolbarCloseTimerRef = useRef(null);
  const openStyleBar = useCallback(() => {
    window.clearTimeout(toolbarCloseTimerRef.current);
    setToolbarClosing(false);
    setStyleBarOpen(true);
  }, []);
  const closeStyleBar = useCallback(() => {
    setTypeOpen(false);
    setMoreOpen(false);
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    setToolbarClosing(true);
    window.clearTimeout(toolbarCloseTimerRef.current);
    toolbarCloseTimerRef.current = window.setTimeout(() => {
      toolbarCloseTimerRef.current = null;
      setToolbarClosing(false);
      setStyleBarOpen(false);
    }, reducedMotion ? 640 : 820);
  }, []);
  const saveTimerRef = useRef(null);
  const skipAutoSaveRef = useRef(true);
  const dirtyRef = useRef(false);
  const onSaveRef = useRef(onSave);
  onSaveRef.current = onSave;
  const onDraftChangeRef = useRef(onDraftChange);
  onDraftChangeRef.current = onDraftChange;
  const editorRef = useRef(null);
  const titleRef = useRef(null);
  const updateInlineFormatState = useCallback((element) => {
    const next = element && editorRef.current?.contains(element)
      ? getInlineFormatState(element)
      : EMPTY_INLINE_FORMAT_STATE;
    setInlineFormatState((current) => (
      Object.keys(next).every((format) => current[format] === next[format]) ? current : next
    ));
  }, []);
  const focusedBlock = blocks.find((block) => block.id === focusedId);
  const focusedIndex = blocks.findIndex((block) => block.id === focusedId);
  const currentType = focusedBlock?.type || 'p';
  const currentTextType = focusedBlock && MARKER_BLOCK_TYPES.has(focusedBlock.type)
    ? focusedBlock.textStyle || currentType
    : currentType;
  const currentFontType = focusedBlock && MARKER_BLOCK_TYPES.has(focusedBlock.type) && focusedBlock.textStyle
    ? focusedBlock.textStyle
    : focusedBlock?.type;
  const currentFontSize = focusedBlock?.fontSize ?? BLOCK_FONT_SIZES[currentFontType] ?? BLOCK_FONT_SIZES.p;
  const currentFontFamily = focusedBlock?.fontFamily
    || (focusedBlock?.type === 'code' || focusedBlock?.textStyle === 'code' ? 'fira-code' : 'dm-sans');
  const currentAlignment = focusedBlock?.textAlign || 'left';
  const currentBackgroundOpacity = focusedBlock?.backgroundColorOpacity ?? 100;
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);
  const rememberSelection = useCallback((id, start, end) => { selectionRef.current = { id, start, end }; }, []);
  const focusBlock = useCallback((id, resetSelection = false) => {
    setFocusedId(id);
    if (resetSelection) {
      selectionRef.current = { id, start: 0, end: 0 };
      window.getSelection()?.removeAllRanges();
      return;
    }
    const target = editorRef.current?.querySelector(`[data-block-id="${id}"]`);
    if (target instanceof HTMLElement && target.getAttribute('contenteditable') === 'true') {
      if (document.activeElement === target) {
        const selection = getEditableSelection(target);
        rememberSelection(id, selection.start, selection.end);
      } else {
        selectionRef.current = { id, start: 0, end: 0 };
      }
    } else selectionRef.current = { id, start: 0, end: 0 };
  }, [rememberSelection]);
  const syncEditableSelection = () => {
    const selection = window.getSelection();
    if (!selection?.rangeCount) {
      updateInlineFormatState(null);
      return;
    }
    const { commonAncestorContainer } = selection.getRangeAt(0);
    const node = commonAncestorContainer instanceof Element
      ? commonAncestorContainer
      : commonAncestorContainer.parentElement;
    const editable = node?.closest("[contenteditable='true'][data-block-id]");
    if (!editable || !editorRef.current?.contains(editable)) {
      updateInlineFormatState(null);
      return;
    }
    const id = editable.getAttribute('data-block-id');
    if (!id) {
      updateInlineFormatState(null);
      return;
    }
    selectionRef.current = { id, ...getEditableSelection(editable) };
    updateInlineFormatState(editable);
  };
  useEffect(() => {
    const clearSelectionOutsideToolbar = (event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (target.closest(`.${s.block}, .${s.toolbar}, .${s.styleFab}, .${s.fab}`)) return;
      selectionRef.current = null;
      updateInlineFormatState(null);
      setFocusedId(null);
      setTypeOpen(false);
      setMoreOpen(false);
    };
    const rememberEditableSelection = () => {
      if (toolbarPointerDownRef.current) return;
      const active = document.activeElement;
      if (active instanceof Element && active.closest(`.${s.toolbar}`)) return;
      syncEditableSelection();
    };
    document.addEventListener('pointerdown', clearSelectionOutsideToolbar);
    document.addEventListener("focusin", clearSelectionOutsideToolbar);
    document.addEventListener('selectionchange', rememberEditableSelection);
    return () => {
      document.removeEventListener('pointerdown', clearSelectionOutsideToolbar);
      document.removeEventListener("focusin", clearSelectionOutsideToolbar);
      document.removeEventListener('selectionchange', rememberEditableSelection);
    };
  }, []);
  const blocksRef = useRef(blocks);
  blocksRef.current = blocks;

  const persist = useCallback(() => {
    window.clearTimeout(saveTimerRef.current);
    dirtyRef.current = false;
    try {
      const result = onSaveRef.current({ title: title.trim(), blocks, noteBlockStyles: blocksToNoteBlockStyles(blocks), headerColor, titleIcon, tags, attachments });
      if (result && typeof result.then === 'function') {
        return result.then(
          () => setSaveError(''),
          (error) => {
            const message = error instanceof Error ? error.message : 'Não foi possível salvar a tarefa.';
            setSaveError(message);
          },
        );
      }
      setSaveError('');
      return null;
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'Não foi possível salvar a tarefa.');
      return null;
    }
  }, [attachments, blocks, headerColor, tags, title, titleIcon]);

  useEffect(() => {
    onDraftChangeRef.current({ title: title.trim(), markdown: blocksToMarkdown(blocks) });
  }, [blocks, title]);

  useEffect(() => {
    if (skipAutoSaveRef.current) {
      skipAutoSaveRef.current = false;
      return undefined;
    }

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
  useEffect(() => {
    if (!typeOpen) return undefined;
    const blockId = focusedId || selectionRef.current?.id;
    if (!blockId) return undefined;
    let secondFrame = 0;
    const frame = window.requestAnimationFrame(() => {
      secondFrame = window.requestAnimationFrame(() => {
      const target = editorRef.current?.querySelector(`[data-block-id="${blockId}"]`);
      if (!(target instanceof HTMLElement)) return;
      const block = target.closest(`.${s.block}`) || target;
      const topBar = pageRef.current?.querySelector(`.${s.topBar}`);
      const page = pageRef.current;
      if (!(page instanceof HTMLElement)) return;
      const topInset = topBar instanceof HTMLElement
        ? topBar.getBoundingClientRect().bottom + 16
        : 88;
      const distance = block.getBoundingClientRect().top - topInset;
      if (Math.abs(distance) > 2) {
        page.scrollTo({
          top: page.scrollTop + distance,
          behavior: 'smooth',
        });
      }
      });
    });
    return () => {
      window.cancelAnimationFrame(frame);
      window.cancelAnimationFrame(secondFrame);
    };
  }, [focusedId, typeOpen]);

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
    window.clearTimeout(toolbarCloseTimerRef.current);
  }, []);

  const updateBlock = useCallback((updated) => {
    setBlocks((current) => current.map((block) => block.id === updated.id ? updated : block));
  }, []);
  const setBlockType = useCallback((block, type) => {
    if (MARKER_BLOCK_TYPES.has(type)) {
      const textStyle = MARKER_BLOCK_TYPES.has(block.type)
        ? block.textStyle
        : (TEXT_STYLE_TYPES.has(block.type) ? block.type : undefined);
      updateBlock({ ...block, type, ...(textStyle ? { textStyle } : { textStyle: undefined }) });
      return;
    }
    updateBlock({ ...block, type, textStyle: undefined });
  }, [updateBlock]);
  const resetBlockStyle = useCallback((block) => {
    updateBlock(block.type === 'table'
      ? {
        ...block,
        textColor: undefined,
        backgroundColor: undefined,
        backgroundColorOpacity: undefined,
        textStyle: undefined,
        textAlign: undefined,
        indent: undefined,
        fontSize: undefined,
        fontFamily: undefined,
      }
      : { ...block, type: 'p', textStyle: undefined, textAlign: undefined, checked: false });
    setTypeOpen(false);
  }, [updateBlock]);
  const clearSelectedStyle = useCallback((block) => {
    if (MARKER_BLOCK_TYPES.has(block.type) && block.textStyle) {
      updateBlock({ ...block, textStyle: undefined, textAlign: undefined });
      setTypeOpen(false);
      return;
    }
    resetBlockStyle(block);
  }, [resetBlockStyle, updateBlock]);
  const removeSelectedStyle = useCallback((block, type) => {
    if (MARKER_BLOCK_TYPES.has(block.type) && TEXT_STYLE_TYPES.has(type)) {
      if (block.textStyle === type) clearSelectedStyle(block);
      return;
    }
    if (block.type === type) clearSelectedStyle(block);
  }, [clearSelectedStyle]);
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
        const editable = editorRef.current?.querySelector(`[data-block-id="${nextBlock.id}"]`);
        editable?.focus();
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
        const editable = editorRef.current?.querySelector(`[data-block-id="${previous.id}"]`);
        editable?.focus();
        if (editable) {
          const offset = markdownTextLength(previous.content);
          setEditableSelection(editable, offset);
        }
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
      const editable = editorRef.current?.querySelector(`[data-block-id="${focusTarget.id}"]`);
      editable?.focus();
      if (editable) setEditableSelection(editable, markdownTextLength(focusTarget.content));
    }, 0);
    setTypeOpen(false);
    setFocusedId(focusTarget.id);
  }, []);
  const navigateBlock = useCallback((id, direction, position) => {
    const current = blocksRef.current;
    const index = current.findIndex((block) => block.id === id);
    const target = current[direction === 'previous' ? index - 1 : index + 1];
    if (!target) return;
    const currentSelection = selectionRef.current?.id === id ? selectionRef.current : { start: 0, end: 0 };
    window.setTimeout(() => {
      const editable = editorRef.current?.querySelector(`[data-block-id="${target.id}"]`);
      editable?.focus();
      if (!editable) return;
      const offset = position === 'end'
        ? markdownTextLength(target.content)
        : position === 'preserve' ? currentSelection.start : 0;
      setEditableSelection(editable, offset);
    }, 0);
  }, []);

  const addBlock = useCallback((type = 'p') => {
    const block = { id: newId(), type, content: type === 'table' ? emptyTable() : '', checked: false };
    setBlocks((current) => {
      const selectedIndex = current.findIndex((item) => item.id === focusedId);
      const next = [...current];
      next.splice(selectedIndex < 0 ? next.length : selectedIndex + 1, 0, block);
      return next;
    });
    setFocusedId(block.id);
    window.setTimeout(() => {
      const target = editorRef.current?.querySelector(`[data-block-id="${block.id}"]`);
      (target?.matches("[contenteditable='true']") ? target : target?.querySelector('input'))?.focus();
    }, 0);
  }, [focusedId]);
  const addDivider = useCallback(() => {
    const divider = { id: newId(), type: 'divider', content: '---', checked: false };
    setBlocks((current) => {
      const selectedIndex = current.findIndex((item) => item.id === focusedId);
      const next = [...current];
      next.splice(selectedIndex < 0 ? next.length : selectedIndex + 1, 0, divider);
      return next;
    });
    setMoreOpen(false);
    setTypeOpen(false);
  }, [focusedId]);

  const moveBlock = useCallback((id, direction) => {
    setBlocks((current) => {
      const index = current.findIndex((block) => block.id === id);
      const nextIndex = index + direction;
      if (index < 0 || nextIndex < 0 || nextIndex >= current.length) return current;
      const next = [...current];
      [next[index], next[nextIndex]] = [next[nextIndex], next[index]];
      return next;
    });
  }, []);

  const applyFormatting = (command, value) => {
    const active = document.activeElement;
    const editable = active instanceof HTMLElement
      && active.getAttribute('contenteditable') === 'true'
      && active.closest(`.${s.block}`)
      ? active
      : null;
    const fromToolbar = active instanceof Element && active.closest(`.${s.toolbar}`);
    const remembered = fromToolbar ? selectionRef.current : null;
    const blockId = editable ? focusedId : remembered?.id || focusedId;
    const block = blocks.find((item) => item.id === blockId);
    const target = editable || editorRef.current?.querySelector(`[data-block-id="${blockId}"]`);
    if (!block || !(target instanceof HTMLElement) || target.getAttribute('contenteditable') !== 'true') return;
    const currentSelection = editable ? getEditableSelection(target) : null;
    const rememberedSelection = selectionRef.current?.id === blockId ? selectionRef.current : null;
    const selection = currentSelection
      && (currentSelection.start !== currentSelection.end
        || !rememberedSelection
        || rememberedSelection.start === rememberedSelection.end)
      ? currentSelection
      : rememberedSelection;
    if (!selection && !block.content) return;
    const formatSelection = !selection || (selection.start === selection.end && block.content)
      ? { start: 0, end: markdownTextLength(block.content) }
      : selection;
    target.focus();
    setEditableSelection(target, formatSelection.start, formatSelection.end);
    applyInlineCommand(target, command, value);
    const content = serializeEditableContent(target);
    const nextSelection = getEditableSelection(target);
    selectionRef.current = { id: blockId, ...nextSelection };
    if (content !== block.content) updateBlock({ ...block, content });
    updateInlineFormatState(target);
    window.requestAnimationFrame(() => {
      target.focus();
      setEditableSelection(target, nextSelection.start, nextSelection.end);
      updateInlineFormatState(target);
    });
  };

  const selectedLabel = useMemo(
    () => BLOCK_TYPES.find(([type]) => type === currentTextType)?.slice(1).join(' ') || '¶ Texto',
    [currentTextType],
  );
  const selectedTitleIcon = focusIconOptions.find(({ name }) => name === titleIcon);
  const SelectedTitleIcon = selectedTitleIcon?.Icon;

  return (
    <div className={`${s.page}${documentMode ? ` ${s.embedded}` : ''}${styleBarOpen ? ` ${s.toolbarOpen}` : ''}`} ref={pageRef} style={{ '--toolbar-color': headerColor }}>
      <header className={s.topBar} style={{ '--header-color': headerColor }}>
        <div className={s.topBarMain}>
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
              aria-label={titleAriaLabel || (documentMode ? 'Título da página' : 'Título da tarefa')}
            />
          </div>
          {!documentMode && (
            <button
              type="button"
              className={s.save}
              onClick={persist}
              aria-label="Salvar alterações"
            >
              Salvar
            </button>
          )}
          <div className={s.historyActions} role="group" aria-label="Histórico de edição">
            <button type="button" className={s.historyAction} onClick={undo} disabled={!canUndo} aria-label="Desfazer">
              <ArrowCounterClockwise size={18} />
            </button>
            <button type="button" className={s.historyAction} onClick={redo} disabled={!canRedo} aria-label="Refazer">
              <ArrowClockwise size={18} />
            </button>
          </div>
          <button type="button" className={s.close} onClick={handleBack} aria-label={documentMode ? 'Voltar para páginas' : 'Fechar editor'}>
            <CaretDown size={17} weight="regular" />
          </button>
        </div>

        <div className={`${s.metaBar}${documentMode ? ` ${s.documentMetaBar}` : ''}`}>
          {!documentMode && (
            <button
              type="button"
              className={`${s.taskCheck}${taskCompleted ? ` ${s.taskCheckDone}` : ''}`}
              onClick={onToggleCompleted}
              aria-label={taskCompleted ? 'Reabrir tarefa' : 'Concluir tarefa'}
              aria-pressed={taskCompleted}
            >
              {taskCompleted && <span className={s.taskCheckDot} aria-hidden="true" />}
            </button>
          )}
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
            aria-label={hideHandles ? 'mostrar seis pontos' : 'ocultar seis pontos'}
            aria-pressed={hideHandles}
          >
            {hideHandles ? 'mostrar seis pontos' : 'ocultar seis pontos'}
          </button>
        </div>
      </header>

      {titleMenuOpen && (
        <div className={s.titleMenu} role="dialog" aria-label="Personalizar título">
          <div className={s.colorOptions}>
            <button
              type="button"
              className={`${s.iconOption}${headerColor === 'transparent' ? ` ${s.iconOptionSelected}` : ''}`}
              aria-label="Sem cor de cabeçalho"
              aria-pressed={headerColor === 'transparent'}
              onClick={() => setHeaderColor('transparent')}
            >
              ∅
            </button>
            {HEADER_COLORS.map(({ name, value: color }) => (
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
            <button type="button" onClick={addAttachment}><span>adicionar</span></button>
          </div>
        </section>
      )}

      <main className={`${s.editor}${typeOpen ? ` ${s.editorTypeOpen}` : ''}`} ref={editorRef}>
        {saveError && <p className={s.error} role="alert">{saveError}</p>}
        {blocks.map((block) => (
          <Block
            key={block.id}
            block={block}
            focused={focusedId === block.id}
            styleMenuOpen={typeOpen && focusedId === block.id}
            onFocus={focusBlock}
            onSelectionChange={rememberSelection}
            onOpenType={(id) => {
              const sameBlock = focusedId === id;
              setFocusedId(id);
              setTypeOpen((open) => sameBlock ? !open : true);
              setMoreOpen(false);
              openStyleBar();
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
          onMouseDown={(event) => event.preventDefault()}
          onClick={openStyleBar}
          aria-label="Abrir opções de estilo"
          aria-expanded={false}
        >
          <TextAa size={22} />
        </button>
      )}

      {styleBarOpen && (
        <div
          className={s.toolbar}
          style={{ '--toolbar-color': headerColor }}
          onPointerDownCapture={(event) => {
            if (!(event.target instanceof Element) || !event.target.closest('button')) return;
            toolbarPointerDownRef.current = true;
            syncEditableSelection();
          }}
          onPointerUpCapture={() => {
            window.requestAnimationFrame(() => { toolbarPointerDownRef.current = false; });
          }}
          onPointerCancelCapture={() => { toolbarPointerDownRef.current = false; }}
          onClick={() => {
            window.requestAnimationFrame(() => { toolbarPointerDownRef.current = false; });
          }}
          onMouseDown={(event) => {
            if (window.matchMedia('(pointer: coarse)').matches) return;
            if (event.target instanceof Element && event.target.closest('button')) event.preventDefault();
          }}
        >
        {moreOpen && (
          <div className={`${s.mobileMorePopup} ${s.desktopMorePopup}`} role="group" aria-label="Mais ações do editor">
            <span className={s.formatLabel}>mais ações</span>
            <div className={s.moreBlockStyles} role="group" aria-label="Estilos de bloco e inserções">
              {BLOCK_TYPES.filter(([type]) => ['bullet', 'check', 'quote'].includes(type)).map(([type, icon, label]) => (
                <button
                  type="button"
                  key={type}
                  className={s.moreBlockStyle}
                  aria-label={`Aplicar estilo ${label}`}
                  aria-pressed={currentType === type}
                  disabled={!focusedBlock}
                  onClick={() => {
                    if (!focusedBlock) return;
                    if (currentType === type) resetBlockStyle(focusedBlock);
                    else setBlockType(focusedBlock, type);
                  }}
                >
                  <span className={s.moreActionIcon}>{icon}</span><span>{label}</span>
                </button>
              ))}
              <button type="button" onClick={() => { addBlock('table'); setMoreOpen(false); }} aria-label="Inserir tabela">
                <span className={s.moreActionIcon}><Table size={18} aria-hidden="true" /></span><span>Tabela</span>
              </button>
            </div>
            <div className={s.moreActionsRow}>
              <button type="button" onClick={() => { setDetailsOpen((open) => !open); setMoreOpen(false); }} aria-label="Etiquetas e anexos" aria-expanded={detailsOpen}>
                <span className={s.moreActionIcon}><Paperclip size={18} aria-hidden="true" /></span><span>Etiquetas e anexos</span>
              </button>
              <button type="button" onClick={addDivider} aria-label="Adicionar separador entre blocos">
                <span className={s.moreActionIcon}><Minus size={18} aria-hidden="true" /></span><span>Separador</span>
              </button>
            </div>
            <button type="button" onClick={() => { if (focusedBlock) clearSelectedStyle(focusedBlock); setMoreOpen(false); }} aria-label="Remover estilo" disabled={!focusedBlock}>
              <span className={s.moreActionIcon}><X size={18} aria-hidden="true" /></span><span>Remover estilo</span>
            </button>
            <button type="button" onClick={closeStyleBar} aria-label="Fechar barra de estilos">
              <span className={s.moreActionIcon}><X size={18} aria-hidden="true" /></span><span>Fechar barra</span>
            </button>
          </div>
        )}
          {typeOpen && (
            <div id="block-style-menu" className={s.typePopup} role="group" aria-label="Tipo e formatação do bloco">
              {focusedBlock?.type !== 'table' && (
                <div className={s.typeTextRow}>
                  {[
                    ['h1', 'título'],
                    ['h2', 'cabeçalho'],
                    ['h3', 'subtítulo'],
                    ['p', 'corpo'],
                    ['code', 'estilo fixo'],
                  ].map(([type, label]) => (
                    <button
                      type="button"
                      key={type}
                      className={`${s.typeTextButton}${currentTextType === type ? ` ${s.typeSelected}` : ''}`}
                      data-block-type={type}
                      aria-pressed={currentTextType === type}
                      onClick={() => {
                        if (!focusedBlock) return;
                        if (MARKER_BLOCK_TYPES.has(focusedBlock.type)) {
                          updateBlock({ ...focusedBlock, textStyle: type, fontSize: BLOCK_FONT_SIZES[type] });
                        } else {
                          updateBlock({ ...focusedBlock, type, textStyle: undefined });
                        }
                      }}
                      onDoubleClick={() => focusedBlock && removeSelectedStyle(focusedBlock, type)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}
              {focusedBlock && <div className={s.blockTypographyControls}>
                <label>
                  <span>tamanho</span>
                  <span className={s.blockSelectControl}>
                    <select
                      aria-label="Tamanho do texto"
                      value={currentFontSize}
                      onChange={(event) => updateBlock({ ...focusedBlock, fontSize: Number(event.currentTarget.value) })}
                    >
                      {NOTE_FONT_SIZES.map((size) => (
                        <option key={size} value={size}>{size}</option>
                      ))}
                    </select>
                    <CaretDown className={s.blockSelectIcon} size={15} weight="bold" aria-hidden="true" />
                  </span>
                </label>
                <label>
                  <span>fonte</span>
                  <span className={s.blockSelectControl}>
                    <select
                      aria-label="Fonte do texto"
                      value={currentFontFamily}
                      onChange={(event) => updateBlock({ ...focusedBlock, fontFamily: event.currentTarget.value })}
                    >
                      {BLOCK_FONT_FAMILIES.map(({ value, label }) => (
                        <option key={value} value={value}>{label}</option>
                      ))}
                    </select>
                    <CaretDown className={s.blockSelectIcon} size={15} weight="bold" aria-hidden="true" />
                  </span>
                </label>
              </div>}
              {focusedBlock && <div className={s.blockLayoutControls}>
                <div className={s.blockAlignmentOptions} role="group" aria-label="Alinhamento do bloco">
                  {ALIGNMENT_OPTIONS.map(({ value, label, Icon }) => (
                    <button
                      type="button"
                      key={value}
                      aria-label={`Alinhar à ${label.toLocaleLowerCase('pt-BR')}`}
                      aria-pressed={currentAlignment === value}
                      onClick={() => updateBlock({ ...focusedBlock, textAlign: value })}
                    >
                      <span className={s.moreActionIcon}><Icon size={20} aria-hidden="true" /></span>
                    </button>
                  ))}
                </div>
                <div className={s.mobileInlineFormatOptions} role="group" aria-label="Formatação do texto">
                  <button type="button" onClick={() => applyFormatting('bold')} aria-label="Negrito" aria-pressed={inlineFormatState.bold}>
                    <span className={s.moreActionIcon}><b>B</b></span>
                  </button>
                  <button type="button" onClick={() => applyFormatting('italic')} aria-label="Itálico" aria-pressed={inlineFormatState.italic}>
                    <span className={s.moreActionIcon}><i>I</i></span>
                  </button>
                  <button type="button" onClick={() => applyFormatting('underline')} aria-label="Sublinhado" aria-pressed={inlineFormatState.underline}>
                    <span className={s.moreActionIcon}><u>U</u></span>
                  </button>
                  <button type="button" onClick={() => applyFormatting('strikeThrough')} aria-label="Tachado" aria-pressed={inlineFormatState.strikeThrough}>
                    <span className={s.moreActionIcon}><s>S</s></span>
                  </button>
                </div>
                <div className={s.blockIndentOptions} role="group" aria-label="Recuo do bloco">
                  <button
                    type="button"
                    aria-label="Diminuir recuo"
                    disabled={!focusedBlock.indent}
                    onClick={() => updateBlock({ ...focusedBlock, indent: Math.max(0, (focusedBlock.indent || 0) - 1) })}
                  >
                    <span className={s.moreActionIcon}><TextOutdent size={20} aria-hidden="true" /></span>
                  </button>
                  <button
                    type="button"
                    aria-label="Aumentar recuo"
                    disabled={(focusedBlock.indent || 0) >= NOTE_BLOCK_MAX_INDENT}
                    onClick={() => updateBlock({ ...focusedBlock, indent: Math.min(NOTE_BLOCK_MAX_INDENT, (focusedBlock.indent || 0) + 1) })}
                  >
                    <span className={s.moreActionIcon}><TextIndent size={20} aria-hidden="true" /></span>
                  </button>
                </div>
              </div>}
              {focusedBlock && <div className={s.blockColorControls} aria-label="Cores do bloco">
                <div className={s.blockColorGroup} role="group" aria-label="Cor do texto">
                  <button type="button" className={s.defaultColor} aria-label="Cor do texto padrão" aria-pressed={!focusedBlock?.textColor} onClick={() => focusedBlock && updateBlock({ ...focusedBlock, textColor: undefined })}><Prohibit size={16} aria-hidden="true" /></button>
                  {BLOCK_TEXT_COLORS.map(({ name, value }) => (
                    <button type="button" key={value} className={s.blockColorOption} style={{ backgroundColor: value }} aria-label={`Cor do texto ${name}`} aria-pressed={focusedBlock?.textColor === value} onClick={() => focusedBlock && updateBlock({ ...focusedBlock, textColor: value })} />
                  ))}
                </div>
                <div className={s.blockColorGroup} role="group" aria-label="Cor de fundo">
                  <button type="button" className={s.defaultColor} aria-label="Cor de fundo padrão" aria-pressed={!focusedBlock?.backgroundColor} onClick={() => focusedBlock && updateBlock({ ...focusedBlock, backgroundColor: undefined, backgroundColorOpacity: undefined })}><Prohibit size={16} aria-hidden="true" /></button>
                  {BLOCK_BACKGROUND_COLORS.map(({ name, value }) => (
                    <button type="button" key={value} className={s.blockColorOption} style={{ backgroundColor: value }} aria-label={`Cor de fundo ${name}`} aria-pressed={focusedBlock?.backgroundColor === value} onClick={() => focusedBlock && updateBlock({ ...focusedBlock, backgroundColor: value })} />
                  ))}
                </div>
                <label className={s.backgroundOpacityControl}>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={currentBackgroundOpacity}
                    className={`${s.backgroundOpacitySlider}${currentBackgroundOpacity === 0 ? ` ${s.backgroundOpacityAtMin}` : ''}${currentBackgroundOpacity === 100 ? ` ${s.backgroundOpacityAtMax}` : ''}`}
                    style={{
                      '--book-progress': `${currentBackgroundOpacity}%`,
                      '--book-active': currentBackgroundOpacity === 0 ? '#29292b' : 'var(--accent)',
                      '--book-thumb-shadow': currentBackgroundOpacity === 0 ? 'none' : '0 0 0 3px var(--accent)',
                    }}
                    disabled={!focusedBlock.backgroundColor}
                    aria-label="Opacidade da cor de fundo"
                    onChange={(event) => updateBlock({ ...focusedBlock, backgroundColorOpacity: Number(event.currentTarget.value) })}
                  />
                  <output>{currentBackgroundOpacity}%</output>
                </label>
              </div>}
            </div>
          )}
          <div className={`${s.formatBar}${toolbarClosing ? ` ${s.toolbarClosing}` : ''}`}>
            <button className={s.mobileToolbarButton} type="button" onClick={() => { setTypeOpen((open) => !open); setMoreOpen(false); }} aria-label={`Estilo: ${selectedLabel}`} aria-expanded={typeOpen}>
              <TextAa size={27} weight="regular" />
            </button>
            <button className={s.mobileToolbarButton} type="button" onClick={() => focusedBlock && moveBlock(focusedBlock.id, -1)} disabled={!focusedBlock || focusedIndex <= 0} aria-label="Mover bloco para cima">
              <ArrowUp size={22} />
            </button>
            <button className={s.mobileToolbarButton} type="button" onClick={() => focusedBlock && moveBlock(focusedBlock.id, 1)} disabled={!focusedBlock || focusedIndex >= blocks.length - 1} aria-label="Mover bloco para baixo">
              <ArrowDown size={22} />
            </button>
            <button className={`${s.mobileToolbarButton} ${s.deleteBlockButton}`} type="button" onClick={() => focusedBlock && deleteBlock(focusedBlock.id)} disabled={!focusedBlock} aria-label="Excluir bloco">
              <Trash size={18} aria-hidden="true" />
            </button>
            <button className={`${s.mobileToolbarButton} ${s.moreActionsButton}`} type="button" onClick={() => { setMoreOpen((open) => !open); setTypeOpen(false); }} aria-label="Mais ações" aria-expanded={moreOpen}>
              <DotsThree size={22} weight="bold" />
            </button>
            <button className={s.mobileToolbarButton} type="button" onClick={closeStyleBar} aria-label="Fechar barra de estilos">
              <X size={18} aria-hidden="true" />
            </button>
            <button className={s.desktopToolbarButton} type="button" onClick={() => { setTypeOpen((open) => !open); setMoreOpen(false); }} aria-label={`Estilo: ${selectedLabel}`} aria-expanded={typeOpen}>
              <TextAa size={27} weight="regular" />
            </button>
            <button className={`${s.desktopToolbarButton} ${s.deleteBlockButton}`} type="button" onClick={() => focusedBlock && deleteBlock(focusedBlock.id)} disabled={!focusedBlock} aria-label="Excluir bloco">
              <Trash size={18} aria-hidden="true" />
            </button>
            <button className={s.desktopToolbarButton} type="button" onClick={() => { setMoreOpen((open) => !open); setTypeOpen(false); }} aria-label="Mais ações" aria-expanded={moreOpen}>
              <DotsThree size={22} weight="bold" />
            </button>
            <button className={s.desktopToolbarButton} type="button" onClick={() => addBlock('check')} aria-label="Adicionar checklist">
              <ListChecks size={27} weight="regular" />
            </button>
            <button className={s.desktopToolbarButton} type="button" onClick={() => addBlock('table')} aria-label="Inserir tabela">
              <Table size={27} weight="regular" />
            </button>
            <button className={s.desktopToolbarButton} type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => applyFormatting('createLink', 'https://')} aria-label="Inserir link">
              <LinkSimple size={27} weight="regular" />
            </button>
            <button className={s.desktopToolbarButton} type="button" onClick={() => setDetailsOpen((open) => !open)} aria-label="Etiquetas e anexos" aria-expanded={detailsOpen}>
              <Paperclip size={27} weight="regular" />
            </button>
            <button className={s.desktopToolbarButton} type="button" onClick={closeStyleBar} aria-label="Fechar barra de estilos">
              <X size={27} weight="regular" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
