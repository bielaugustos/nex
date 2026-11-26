import { describe, expect, it } from 'vitest';
import { parseInline, isSafeUrl } from './inlineMarkdown.js';
import { parseTable, serializeTable, isTableBlock } from './markdownTable.js';
import { markdownToBlocks, blocksToMarkdown } from '../components/MarkdownEditor.jsx';

describe('parseInline', () => {
  it('reconhece negrito, itálico e links seguros', () => {
    const tokens = parseInline('a **b** *c* [x](https://e.com)');
    expect(tokens.map((token) => token.type)).toEqual(['text', 'bold', 'text', 'italic', 'text', 'link']);
  });
  it('trata links inseguros como texto', () => {
    expect(isSafeUrl('javascript:alert(1)')).toBe(false);
    expect(parseInline('[x](javascript:alert(1))').every((token) => token.type === 'text')).toBe(true);
  });
});

describe('tabelas markdown', () => {
  it('preserva espaços digitados e pipes escapados', () => {
    const rows = [['a ', 'b|c'], ['', 'd']];
    expect(parseTable(serializeTable(rows))).toEqual(rows);
  });
  it('faz roundtrip bloco <-> markdown', () => {
    const md = 'texto\n| h1 | h2 |\n| --- | --- |\n| 1 | 2 |\nfim';
    const blocks = markdownToBlocks(md);
    expect(blocks.map((block) => block.type)).toEqual(['p', 'table', 'p']);
    expect(blocksToMarkdown(blocks)).toBe(md);
    expect(isTableBlock(['| a |', '| --- |'])).toBe(true);
  });
});
