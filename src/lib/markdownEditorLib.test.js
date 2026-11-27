import { describe, expect, it } from 'vitest';
import { parseInline, isSafeUrl } from './inlineMarkdown.js';
import { parseTable, serializeTable, isTableBlock } from './markdownTable.js';
import { markdownToBlocks, blocksToMarkdown, blocksToNoteBlockStyles } from '../components/MarkdownEditor.jsx';
import { createPlanItem, normalizeNoteBlockStyles } from '../models/plan.js';

describe('parseInline', () => {
  it('reconhece negrito, itálico e links seguros', () => {
    const tokens = parseInline('a **b** *c* [x](https://e.com)');
    expect(tokens.map((token) => token.type)).toEqual(['text', 'bold', 'text', 'italic', 'text', 'link']);
  });
  it('reconhece negrito e itálico combinados', () => {
    expect(parseInline('***texto***')).toEqual([
      { type: 'boldItalic', children: [{ type: 'text', text: 'texto' }] },
    ]);
  });
  it('reconhece quebras de linha internas', () => {
    expect(parseInline('a<br><br>b').map((token) => token.type))
      .toEqual(['text', 'lineBreak', 'lineBreak', 'text']);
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
  it('persiste estilos individuais fora do Markdown e reabre sem IDs estáveis', () => {
    const markdown = '# Título\ntexto';
    const blocks = markdownToBlocks(markdown);
    blocks[0] = { ...blocks[0], textColor: '#ef4444', backgroundColor: '#2d2443', fontSize: 28, fontFamily: 'roboto' };
    const saved = createPlanItem({
      title: 'Plano', date: '', targetMinutes: null, priority: 'media',
      notes: blocksToMarkdown(blocks), noteBlockStyles: blocksToNoteBlockStyles(blocks),
    });

    const reopened = markdownToBlocks(saved.notes, saved.noteBlockStyles);
    expect(reopened[0]).toMatchObject({
      type: 'h1', content: 'Título', textColor: '#ef4444', backgroundColor: '#2d2443', fontSize: 28, fontFamily: 'roboto',
    });
    expect(blocksToMarkdown(reopened)).toBe(markdown);
    expect(reopened[0].id).not.toBe(blocks[0].id);
  });
  it('persiste dimensões de linhas e colunas da tabela', () => {
    const markdown = '| A | B |\n| --- | --- |\n| C | D |';
    const blocks = markdownToBlocks(markdown);
    blocks[0] = { ...blocks[0], columnWidths: [70, 30], rowHeights: [72, 300] };
    const saved = createPlanItem({
      title: 'Plano', date: '', targetMinutes: null, priority: 'media',
      notes: blocksToMarkdown(blocks), noteBlockStyles: blocksToNoteBlockStyles(blocks),
    });

    const reopened = markdownToBlocks(saved.notes, saved.noteBlockStyles);
    expect(reopened[0]).toMatchObject({
      type: 'table',
      columnWidths: [70, 30],
      rowHeights: [72, 240],
    });
  });

  it('persiste estilos de texto em checklists e listas sem remover seus marcadores', () => {
    const blocks = markdownToBlocks('[ ] Tarefa\n- Item');
    blocks[0] = { ...blocks[0], textStyle: 'h1' };
    blocks[1] = { ...blocks[1], textStyle: 'h2' };
    const saved = createPlanItem({
      title: 'Plano', date: '', targetMinutes: null, priority: 'media',
      notes: blocksToMarkdown(blocks), noteBlockStyles: blocksToNoteBlockStyles(blocks),
    });

    const reopened = markdownToBlocks(saved.notes, saved.noteBlockStyles);
    expect(reopened.map((block) => [block.type, block.textStyle])).toEqual([
      ['check', 'h1'],
      ['bullet', 'h2'],
    ]);
    expect(saved.notes).toBe('[ ] Tarefa\n- Item');
  });

  it('mantém linhas vazias no mesmo bloco ao salvar e reabrir', () => {
    const markdown = 'texto<br><br>';
    const blocks = markdownToBlocks(markdown);
    expect(blocks).toHaveLength(1);
    expect(blocks[0].content).toBe('texto\n\n');
    expect(blocksToMarkdown(blocks)).toBe(markdown);
  });

  it('normaliza tamanhos antigos para os seis presets e limita fontes à lista segura', () => {
    expect(normalizeNoteBlockStyles([
      { type: 'p', content: 'old size', fontSize: 24, fontFamily: 'fira-code' },
      { type: 'p', content: 'nearest minimum', fontSize: 10 },
      { type: 'p', content: 'nearest maximum', fontSize: 48 },
      { type: 'p', content: 'too small', fontSize: 9, fontFamily: 'roboto' },
      { type: 'p', content: 'too large', fontSize: 49 },
      { type: 'p', content: 'fraction', fontSize: 17.5 },
      { type: 'p', content: 'unsafe font', fontFamily: 'url(javascript:alert(1))' },
    ])).toEqual([
      { type: 'p', content: 'old size', fontSize: 22, fontFamily: 'fira-code' },
      { type: 'p', content: 'nearest minimum', fontSize: 10 },
      { type: 'p', content: 'nearest maximum', fontSize: 28 },
      { type: 'p', content: 'too small', fontFamily: 'roboto' },
      { type: 'p', content: 'too large' },
      { type: 'p', content: 'fraction' },
      { type: 'p', content: 'unsafe font' },
    ]);
  });

  it('mantém estilos e quebras internas no mesmo bloco', () => {
    const blocks = markdownToBlocks('inicial');
    blocks[0] = { ...blocks[0], content: 'linha um \nlinha dois ', textColor: '#22c55e' };
    const saved = createPlanItem({
      title: 'Plano', date: '', targetMinutes: null, priority: 'media',
      notes: blocksToMarkdown(blocks), noteBlockStyles: blocksToNoteBlockStyles(blocks),
    });
    const reopened = markdownToBlocks(saved.notes, saved.noteBlockStyles);
    expect(reopened).toHaveLength(1);
    expect(reopened[0].content).toBe('linha um \nlinha dois');
    expect(reopened[0].textColor).toBe('#22c55e');
  });

  it('ignora metadados visuais inválidos ou incompatíveis com Markdown editado', () => {
    const safe = createPlanItem({
      title: 'Plano', date: '', targetMinutes: null, priority: 'media', notes: 'novo',
      noteBlockStyles: [{ type: 'p', content: 'antigo', textColor: 'url(javascript:alert(1))' }],
    });
    expect(safe).not.toHaveProperty('noteBlockStyles');
    const invalidType = createPlanItem({
      title: 'Plano', date: '', targetMinutes: null, priority: 'media', notes: 'novo',
      noteBlockStyles: [{ type: 'unsupported', content: 'novo', textColor: '#ef4444' }],
    });
    expect(invalidType).not.toHaveProperty('noteBlockStyles');
    expect(markdownToBlocks('novo', [{ type: 'p', content: 'antigo', textColor: '#ef4444' }])[0]).not.toHaveProperty('textColor');
  });

  it('faz roundtrip bloco <-> markdown', () => {
    const md = 'texto\n| h1 | h2 |\n| --- | --- |\n| 1 | 2 |\nfim';
    const blocks = markdownToBlocks(md);
    expect(blocks.map((block) => block.type)).toEqual(['p', 'table', 'p']);
    expect(blocksToMarkdown(blocks)).toBe(md);
    expect(isTableBlock(['| a |', '| --- |'])).toBe(true);
  });
});
