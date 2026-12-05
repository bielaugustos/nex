import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it } from "vitest";
import MarkdownEditor, { blocksToMarkdown, markdownToBlocks } from "../MarkdownEditor.jsx";

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
let root;
let host;

async function renderEditor(props = {}) {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  await act(async () => {
    root.render(React.createElement(MarkdownEditor, { initialNotes: "texto selecionado", ...props }));
  });
}

// The current compact toolbar opens block formatting in the Aa submenu.
async function openInlineFormatting() {
  await act(async () => host.querySelector("button[aria-label^='Estilo:']").click());
  const group = host.querySelector("[aria-label='Formatação do texto']");
  expect(group).not.toBeNull();
  return group;
}

function selectText(element, start, end) {
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  const textNode = walker.nextNode();
  const range = document.createRange();
  range.setStart(textNode, start);
  range.setEnd(textNode, end);
  const selection = window.getSelection();
  selection.removeAllRanges();
  selection.addRange(range);
}

function pointerEvent(type, properties) {
  const event = new Event(type, { bubbles: true });
  Object.entries(properties).forEach(([key, value]) => Object.defineProperty(event, key, { value }));
  return event;
}

afterEach(async () => {
  if (root) await act(async () => root.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
});

describe("MarkdownEditor toolbar selection", () => {
  it("applies formatting without showing Markdown delimiters after keyboard focus moves to the toolbar", async () => {
    let saved;
    await renderEditor({ onSave: (value) => { saved = value; } });
    const editable = host.querySelector("[contenteditable='true'][data-block-id]");

    await act(async () => {
      editable.focus();
      selectText(editable, 0, 5);
      document.dispatchEvent(new Event("selectionchange"));
    });

    await act(async () => {
      host.querySelector("button[aria-label=\"Abrir opções de estilo\"]").click();
    });

    await openInlineFormatting();
    const bold = [...host.querySelectorAll("button")].find((button) => button.getAttribute("aria-label") === "Negrito");
    await act(async () => {
      bold.focus();
      bold.click();
    });
    await act(async () => new Promise((resolve) => window.setTimeout(resolve, 40)));

    expect(editable.textContent).toBe("texto selecionado");
    expect(editable.querySelector("strong").textContent).toBe("texto");
    expect(bold.getAttribute("aria-pressed")).toBe("true");
    expect(document.activeElement).toBe(editable);
    expect(window.getSelection().toString()).toBe("texto");

    const undo = host.querySelector("[aria-label='Histórico de edição'] button[aria-label='Desfazer']");
    const redo = host.querySelector("[aria-label='Histórico de edição'] button[aria-label='Refazer']");
    expect(undo.disabled).toBe(false);
    await act(async () => undo.click());
    expect(editable.querySelector("strong")).toBeNull();
    await act(async () => redo.click());
    expect(editable.querySelector("strong").textContent).toBe("texto");

    await act(async () => host.querySelector("button[aria-label='Salvar alterações']").click());
    expect(saved.blocks[0].content).toBe("**texto** selecionado");
  });

  it.each([
    ["Itálico", "em", "*texto*"],
    ["Sublinhado", "u", "<u>texto</u>"],
    ["Tachado", "s", "~~texto~~"],
  ])("applies %s as rich text and saves Markdown", async (label, tag, markdown) => {
    let saved;
    await renderEditor({ onSave: (value) => { saved = value; } });
    const editable = host.querySelector("[contenteditable='true'][data-block-id]");
    await act(async () => {
      editable.focus();
      selectText(editable, 0, 5);
      document.dispatchEvent(new Event("selectionchange"));
    });
    await act(async () => host.querySelector("button[aria-label='Abrir opções de estilo']").click());
    await openInlineFormatting();
    const formatButton = [...host.querySelectorAll("button")].find((button) => button.getAttribute("aria-label") === label);

    await act(async () => {
      formatButton.focus();
      formatButton.click();
    });
    expect(editable.textContent).toBe("texto selecionado");
    expect(editable.querySelector(tag).textContent).toBe("texto");

    await act(async () => host.querySelector("button[aria-label='Salvar alterações']").click());
    expect(saved.blocks[0].content).toBe(`${markdown} selecionado`);
  });

  it.each([
    ["Negrito", "strong"],
    ["Itálico", "em"],
    ["Sublinhado", "u"],
    ["Tachado", "s"],
  ])("applies %s to the whole selected block when no text range is selected", async (label, tag) => {
    await renderEditor();
    const editable = host.querySelector("[contenteditable='true'][data-block-id]");
    await act(async () => {
      editable.focus();
      selectText(editable, 0, 5);
      document.dispatchEvent(new Event("selectionchange"));
    });
    await act(async () => host.querySelector("button[aria-label='Abrir opções de estilo']").click());
    await act(async () => host.querySelector("button[aria-label^='Estilizar bloco']").click());
    const formatButton = host.querySelector(`button[aria-label='${label}']`);

    await act(async () => {
      formatButton.focus();
      formatButton.click();
    });

    expect(editable.querySelector(tag).textContent).toBe("texto selecionado");
  });

  it("keeps italic formatting when applied to a bold block", async () => {
    let saved;
    await renderEditor({
      initialNotes: "**texto em negrito**",
      onSave: (value) => { saved = value; },
    });
    const editable = host.querySelector("[contenteditable='true'][data-block-id]");
    await act(async () => {
      editable.focus();
      selectText(editable, 0, "texto em negrito".length);
      document.dispatchEvent(new Event("selectionchange"));
    });
    await act(async () => host.querySelector("button[aria-label='Abrir opções de estilo']").click());
    await act(async () => host.querySelector("button[aria-label^='Estilizar bloco']").click());
    await act(async () => {
      const italicButton = host.querySelector("button[aria-label='Itálico']");
      italicButton.focus();
      italicButton.click();
    });

    expect(editable.querySelector("strong em")?.textContent).toBe("texto em negrito");
    await act(async () => host.querySelector("button[aria-label='Salvar alterações']").click());
    expect(saved.blocks[0].content).toBe("***texto em negrito***");

    await act(async () => root.unmount());
    host.remove();
    root = undefined;
    host = undefined;
    await renderEditor({ initialNotes: saved.blocks[0].content });
    const restored = host.querySelector("[contenteditable='true'][data-block-id]");
    expect(restored.querySelector("strong em")?.textContent).toBe("texto em negrito");
  });

  it("uses the last selected range if a mobile toolbar tap collapses the active range", async () => {
    await renderEditor();
    const editable = host.querySelector("[contenteditable='true'][data-block-id]");
    await act(async () => {
      editable.focus();
      selectText(editable, 0, 5);
      document.dispatchEvent(new Event("selectionchange"));
    });
    await act(async () => host.querySelector("button[aria-label='Abrir opções de estilo']").click());
    await openInlineFormatting();
    const bold = host.querySelector("button[aria-label='Negrito']");
    await act(async () => bold.dispatchEvent(new Event("pointerdown", { bubbles: true })));
    await act(async () => {
      selectText(editable, 5, 5);
      document.dispatchEvent(new Event("selectionchange"));
    });

    await act(async () => bold.click());

    expect(editable.querySelector("strong").textContent).toBe("texto");
  });

  it("falls back to rich text when the browser reports success without changing the selection", async () => {
    const descriptor = Object.getOwnPropertyDescriptor(document, "execCommand");
    Object.defineProperty(document, "execCommand", {
      configurable: true,
      value: () => true,
    });

    try {
      await renderEditor();
      const editable = host.querySelector("[contenteditable='true'][data-block-id]");
      await act(async () => {
        editable.focus();
        selectText(editable, 0, 5);
        document.dispatchEvent(new Event("selectionchange"));
      });
      await act(async () => host.querySelector("button[aria-label='Abrir opções de estilo']").click());
      await openInlineFormatting();
      const bold = host.querySelector("button[aria-label='Negrito']");
      await act(async () => {
        bold.focus();
        bold.click();
      });

      expect(editable.querySelector("strong").textContent).toBe("texto");
    } finally {
      if (descriptor) Object.defineProperty(document, "execCommand", descriptor);
      else delete document.execCommand;
    }
  });

  it("falls back to semantic italic markup when the native command returns non-semantic markup", async () => {
    const descriptor = Object.getOwnPropertyDescriptor(document, "execCommand");
    Object.defineProperty(document, "execCommand", {
      configurable: true,
      value: () => {
        const range = window.getSelection().getRangeAt(0);
        range.surroundContents(document.createElement("span"));
        return true;
      },
    });

    try {
      await renderEditor();
      const editable = host.querySelector("[contenteditable='true'][data-block-id]");
      await act(async () => {
        editable.focus();
        selectText(editable, 0, 5);
        document.dispatchEvent(new Event("selectionchange"));
      });
      await act(async () => host.querySelector("button[aria-label='Abrir opções de estilo']").click());
      await openInlineFormatting();
      const italic = host.querySelector("button[aria-label='Itálico']");
      await act(async () => {
        italic.focus();
        italic.click();
      });

      expect(editable.querySelector("em").textContent).toBe("texto");
    } finally {
      if (descriptor) Object.defineProperty(document, "execCommand", descriptor);
      else delete document.execCommand;
    }
  });

  it("preserves the selected text when the native italic command collapses the range", async () => {
    const descriptor = Object.getOwnPropertyDescriptor(document, "execCommand");
    Object.defineProperty(document, "execCommand", {
      configurable: true,
      value: () => {
        const selection = window.getSelection();
        const range = selection.getRangeAt(0);
        range.collapse(false);
        selection.removeAllRanges();
        selection.addRange(range);
        return true;
      },
    });

    try {
      let saved;
      await renderEditor({ onSave: (value) => { saved = value; } });
      const editable = host.querySelector("[contenteditable='true'][data-block-id]");
      await act(async () => {
        editable.focus();
        selectText(editable, 0, 5);
        document.dispatchEvent(new Event("selectionchange"));
      });
      await act(async () => host.querySelector("button[aria-label='Abrir opções de estilo']").click());
      await openInlineFormatting();
      await act(async () => host.querySelector("button[aria-label='Itálico']").click());

      expect(editable.querySelector("em").textContent).toBe("texto");
      await act(async () => host.querySelector("button[aria-label='Salvar alterações']").click());
      expect(saved.blocks[0].content).toBe("*texto* selecionado");
    } finally {
      if (descriptor) Object.defineProperty(document, "execCommand", descriptor);
      else delete document.execCommand;
    }
  });

  it("keeps empty lines inside the same block after focus moves away", async () => {
    let saved;
    await renderEditor({
      initialNotes: 'primeiro\nsegundo',
      onSave: (value) => { saved = value; },
    });
    const [first, second] = host.querySelectorAll("[contenteditable='true'][data-block-id]");
    await act(async () => {
      first.focus();
      selectText(first, first.textContent.length, first.textContent.length);
      first.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
      first.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    });
    await act(async () => second.focus());

    expect(first.textContent).toBe('primeiro\n\n');
    await act(async () => host.querySelector("button[aria-label='Salvar alterações']").click());

    const markdown = blocksToMarkdown(saved.blocks);
    const reopened = markdownToBlocks(markdown);
    expect(markdown).toBe('primeiro<br><br>\nsegundo');
    expect(reopened).toHaveLength(2);
    expect(reopened[0].content).toBe('primeiro\n\n');
  });

  it("does not apply an old block selection after focus leaves the editor", async () => {
    await renderEditor();
    const editable = host.querySelector("[contenteditable='true'][data-block-id]");
    await act(async () => {
      editable.focus();
      selectText(editable, 0, 5);
      editable.dispatchEvent(new Event("keyup", { bubbles: true }));
    });
    await act(async () => {
      host.querySelector("textarea:not([data-block-id])").focus();
    });
    await act(async () => {
      const opener = host.querySelector("button[aria-label=\"Abrir opções de estilo\"]");
      opener.focus();
      opener.click();
    });
    await act(async () => host.querySelector("button[aria-label^='Estilo:']").click());
    // Without an active block, the current menu deliberately has no inline actions.
    expect(host.querySelector("[aria-label='Formatação do texto']")).toBeNull();
    expect(editable.textContent).toBe("texto selecionado");
    expect(editable.querySelector("strong")).toBeNull();

    // Select a different range: formatting must not reuse the stale "texto" range.
    await act(async () => {
      editable.focus();
      selectText(editable, 6, editable.textContent.length);
      document.dispatchEvent(new Event("selectionchange"));
    });
    if (!host.querySelector("[aria-label='Tipo e formatação do bloco']")) {
      await openInlineFormatting();
    }
    const bold = host.querySelector("[aria-label='Formatação do texto'] button[aria-label='Negrito']");
    expect(bold).not.toBeNull();
    await act(async () => {
      bold.focus();
      bold.click();
    });
    expect(editable.textContent).toBe("texto selecionado");
    expect(editable.querySelector("strong")?.textContent).toBe("selecionado");
  });

  it("formats the whole block without inserting placeholder text at a collapsed caret", async () => {
    await renderEditor();
    const editable = host.querySelector("[contenteditable='true'][data-block-id]");
    await act(async () => {
      editable.focus();
      selectText(editable, 5, 5);
      editable.dispatchEvent(new Event("keyup", { bubbles: true }));
    });
    await act(async () => host.querySelector("button[aria-label='Abrir opções de estilo']").click());
    await openInlineFormatting();
    const bold = [...host.querySelectorAll("button")].find((button) => button.getAttribute("aria-label") === "Negrito");

    await act(async () => bold.click());

    expect(editable.textContent).toBe("texto selecionado");
    expect(editable.querySelector("strong").textContent).toBe("texto selecionado");
  });

  it("shows secondary mobile actions from the compact toolbar menu", async () => {
    await renderEditor();
    await act(async () => host.querySelector("button[aria-label='Abrir opções de estilo']").click());
    const moreButton = host.querySelector("button[aria-label='Mais ações']");

    expect(moreButton.textContent).toBe("");
    await act(async () => moreButton.click());

    expect(moreButton.getAttribute("aria-expanded")).toBe("true");
    const menu = host.querySelector("[aria-label='Mais ações do editor']");
    expect(menu).not.toBeNull();
    expect(menu.querySelector("button[aria-label='Inserir tabela']")).not.toBeNull();
    expect(menu.querySelector("button[aria-label='Desfazer']")).toBeNull();
    expect(host.querySelector("[aria-label='Histórico de edição'] button[aria-label='Desfazer']").disabled).toBe(true);
  });

  it("strikes completed checklist text and keeps its checkbox state in the block", async () => {
    await renderEditor({ initialNotes: '' });
    await act(async () => host.querySelector("[contenteditable='true'][data-block-id]").focus());
    await act(async () => host.querySelector("button[aria-label='Abrir opções de estilo']").click());
    const moreButton = host.querySelector("button[aria-label='Mais ações']");
    await act(async () => moreButton.click());
    const checklistAction = host.querySelector("[aria-label='Mais ações do editor'] button[aria-label='Aplicar estilo Checklist']");
    await act(async () => checklistAction.click());

    const block = host.querySelector("[data-block-type='check']");
    const checkbox = block.querySelector("button[aria-label='Marcar item']");
    const editable = block.querySelector("[contenteditable='true']");
    await act(async () => {
      editable.textContent = 'Tarefa concluída';
      editable.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await act(async () => checkbox.click());

    expect(block.className).toContain('checked');
    expect(block.querySelector("button[aria-pressed='true']")).not.toBeNull();
    expect(editable.textContent).toBe('Tarefa concluída');
  });

  it("keeps undo and redo in the header beside close", async () => {
    await renderEditor();
    const header = host.querySelector("header");
    const close = header.querySelector("button[aria-label='Fechar editor']");
    const history = header.querySelector("[aria-label='Histórico de edição']");

    expect(history.nextElementSibling).toBe(close);
    expect(history.querySelector("button[aria-label='Desfazer']")).not.toBeNull();
    expect(history.querySelector("button[aria-label='Refazer']")).not.toBeNull();
  });

  it("hides inline controls until a block is focused and renders one set in the Aa menu", async () => {
    await renderEditor();
    await act(async () => host.querySelector("button[aria-label='Abrir opções de estilo']").click());
    await act(async () => host.querySelector("button[aria-label^='Estilo:']").click());

    const typeMenu = host.querySelector("[aria-label='Tipo e formatação do bloco']");
    expect(typeMenu.querySelector("button[aria-label='Negrito']")).toBeNull();
    expect(typeMenu.querySelector("button[aria-label='Itálico']")).toBeNull();
    expect(typeMenu.querySelector("button[aria-label='Sublinhado']")).toBeNull();
    expect(typeMenu.querySelector("button[aria-label='Tachado']")).toBeNull();

    const editable = host.querySelector("[contenteditable='true'][data-block-id]");
    await act(async () => editable.focus());
    if (!host.querySelector("[aria-label='Tipo e formatação do bloco']")) {
      await openInlineFormatting();
    }
    const group = host.querySelector("[aria-label='Formatação do texto']");
    expect(group).not.toBeNull();
    for (const label of ["Negrito", "Itálico", "Sublinhado", "Tachado"]) {
      expect(group.querySelector(`button[aria-label='${label}']`)).not.toBeNull();
      expect(host.querySelectorAll(`button[aria-label='${label}']`)).toHaveLength(1);
    }
  });

  it("deselects the current block when focus moves outside it", async () => {
    await renderEditor();
    const handle = host.querySelector("button[aria-label^='Estilizar bloco']");
    const block = handle.closest('[data-block-type]');
    await act(async () => handle.click());
    expect(handle.getAttribute('aria-expanded')).toBe('true');

    await act(async () => {
      const outside = host.querySelector("textarea[aria-label='Título da tarefa']");
      outside.dispatchEvent(new Event("pointerdown", { bubbles: true }));
      outside.focus();
    });

    expect(handle.getAttribute('aria-expanded')).toBe('false');
    expect(block.className).not.toContain('focused');
  });

  it("keeps the title color and icon lists closed until the customizer is pressed", async () => {
    await renderEditor();
    const customizer = host.querySelector("button[aria-label='Personalizar título']");

    expect(customizer.getAttribute('aria-expanded')).toBe('false');
    expect(host.querySelector("[role='dialog'][aria-label='Personalizar título']")).toBeNull();
    await act(async () => customizer.click());
    expect(customizer.getAttribute('aria-expanded')).toBe('true');
    expect(host.querySelector("[role='dialog'][aria-label='Personalizar título']")).not.toBeNull();
  });
});


describe("MarkdownEditor block visual styles", () => {
  it("renders saved colors in the unfocused formatted view", async () => {
    await renderEditor({
      initialNotes: "**texto**",
      initialNoteBlockStyles: [{ type: 'p', content: '**texto**', textColor: '#ef4444', backgroundColor: '#2d2443' }],
    });
    const block = host.querySelector('[data-block-type="p"]');
    const strong = block.querySelector('strong');
    const view = strong?.parentElement;
    expect(view).not.toBeNull();
    expect(view.style.color).toBe('#ef4444');
    expect(block.style.backgroundColor).toBe('#2d2443');
  });

  it("saves selected text and background colors with the block and exposes defaults", async () => {
    let saved;
    await renderEditor({ onSave: (value) => { saved = value; } });
    const handle = host.querySelector("button[aria-label^='Estilizar bloco']");

    await act(async () => handle.click());
    expect(handle.getAttribute('aria-expanded')).toBe('true');
    expect(host.querySelector('#block-style-menu')).not.toBeNull();
    const textColor = host.querySelector("button[aria-label='Cor do texto Vermelho']");
    expect(textColor.getAttribute('aria-pressed')).toBe('false');
    expect(host.querySelector("button[aria-label='Cor do texto padrão']").getAttribute('aria-pressed')).toBe('true');

    await act(async () => textColor.click());
    await act(async () => host.querySelector("button[aria-label='Cor de fundo Azul escuro']").click());
    await act(async () => host.querySelector("button[aria-label='Salvar alterações']").click());

    expect(saved.noteBlockStyles[0]).toMatchObject({
      type: 'p', content: 'texto selecionado', textColor: '#ef4444', backgroundColor: '#1d3040',
    });
    expect(host.querySelector("button[aria-label='Cor do texto Vermelho']").getAttribute('aria-pressed')).toBe('true');

    await act(async () => host.querySelector("button[aria-label='Cor de fundo padrão']").click());
    await act(async () => host.querySelector("button[aria-label='Salvar alterações']").click());
    expect(saved.noteBlockStyles[0]).toMatchObject({ textColor: '#ef4444' });
    expect(saved.noteBlockStyles[0]).not.toHaveProperty('backgroundColor');
  });

  it("applies solid background colors at a persisted opacity", async () => {
    let saved;
    await renderEditor({ onSave: (value) => { saved = value; } });
    await act(async () => host.querySelector("button[aria-label^='Estilizar bloco']").click());
    await act(async () => host.querySelector("button[aria-label='Cor de fundo Azul']").click());

    const opacity = host.querySelector("input[aria-label='Opacidade da cor de fundo']");
    expect(opacity.value).toBe("100");
    expect(opacity.disabled).toBe(false);
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(opacity, '35');
      opacity.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(host.querySelector("[data-block-type='p']").style.backgroundColor).toBe("rgba(59, 130, 246, 0.35)");

    await act(async () => host.querySelector("button[aria-label='Salvar alterações']").click());
    expect(saved.noteBlockStyles[0]).toMatchObject({
      backgroundColor: '#3b82f6',
      backgroundColorOpacity: 35,
    });

    await act(async () => root.unmount());
    host.remove();
    root = undefined;
    host = undefined;
    await renderEditor({
      initialNotes: saved.blocks[0].content,
      initialNoteBlockStyles: saved.noteBlockStyles,
    });
    expect(host.querySelector("[data-block-type='p']").style.backgroundColor).toBe("rgba(59, 130, 246, 0.35)");
  });

  it("saves black as a text and background color", async () => {
    let saved;
    await renderEditor({ onSave: (value) => { saved = value; } });
    await act(async () => host.querySelector("button[aria-label^='Estilizar bloco']").click());
    await act(async () => host.querySelector("button[aria-label='Cor do texto Preto']").click());
    await act(async () => host.querySelector("button[aria-label='Cor de fundo Preto']").click());
    await act(async () => host.querySelector("button[aria-label='Salvar alterações']").click());

    expect(saved.noteBlockStyles[0]).toMatchObject({
      textColor: '#000000',
      backgroundColor: '#000000',
    });
  });

  it("applies styles only to the selected block", async () => {
    let saved;
    await renderEditor({ initialNotes: "primeiro\nsegundo", onSave: (value) => { saved = value; } });
    const handles = host.querySelectorAll("button[aria-label^='Estilizar bloco']");

    await act(async () => handles[1].click());
    await act(async () => host.querySelector("button[aria-label='Cor do texto Vermelho']").click());
    await act(async () => host.querySelector("button[aria-label='Salvar alterações']").click());

    expect(saved.noteBlockStyles[0]).toMatchObject({ type: 'p', content: 'primeiro' });
    expect(saved.noteBlockStyles[0]).not.toHaveProperty('textColor');
    expect(saved.noteBlockStyles[1]).toMatchObject({ type: 'p', content: 'segundo', textColor: '#ef4444' });
  });

  it("applies heading typography to checklist text without removing its checkbox", async () => {
    let saved;
    await renderEditor({
      initialNotes: '[ ] tarefa importante',
      onSave: (value) => { saved = value; },
    });
    const handle = host.querySelector("button[aria-label^='Estilizar bloco']");
    await act(async () => handle.click());
    await act(async () => host.querySelector("button[data-block-type='h1']").click());

    expect(host.querySelector("[data-block-type='check']")).not.toBeNull();
    expect(host.querySelector("button[aria-label='Marcar item']")).not.toBeNull();
    expect(host.querySelector("[contenteditable='true'][data-block-id]").style.fontSize).toBe('28px');

    await act(async () => host.querySelector("button[aria-label='Salvar alterações']").click());
    expect(saved.noteBlockStyles[0]).toMatchObject({
      type: 'check',
      content: 'tarefa importante',
      textStyle: 'h1',
    });
    expect(blocksToMarkdown(saved.blocks)).toBe('[ ] tarefa importante');
  });

  it.each([
    ['- item da lista', 'bullet'],
    ['[ ] item da checklist', 'check'],
  ])("uses the 10px body size for %s", async (initialNotes, blockType) => {
    let saved;
    await renderEditor({
      initialNotes,
      onSave: (value) => { saved = value; },
    });
    const handle = host.querySelector("button[aria-label^='Estilizar bloco']");
    await act(async () => handle.click());
    const editable = host.querySelector("[contenteditable='true'][data-block-id]");
    await act(async () => {
      const size = host.querySelector("select[aria-label='Tamanho do texto']");
      size.value = '18';
      size.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await act(async () => host.querySelector("button[data-block-type='p']").click());

    expect(host.querySelector(`[data-block-type='${blockType}']`)).not.toBeNull();
    expect(editable.style.fontSize).toBe('10px');
    await act(async () => host.querySelector("button[aria-label='Salvar alterações']").click());
    expect(saved.noteBlockStyles[0]).toMatchObject({
      type: blockType,
      textStyle: 'p',
      fontSize: 10,
    });
  });

  it("offers list, checklist, and quote styles from More actions and toggles them off on a second click", async () => {
    await renderEditor({ initialNotes: '> citação' });
    await act(async () => host.querySelector("[contenteditable='true'][data-block-id]").focus());
    await act(async () => host.querySelector("button[aria-label='Abrir opções de estilo']").click());
    await act(async () => host.querySelector("button[aria-label='Mais ações']").click());
    const menu = host.querySelector("[aria-label='Mais ações do editor']");
    const quoteOption = menu.querySelector("button[aria-label='Aplicar estilo Citação']");

    expect(menu.querySelector("button[aria-label='Aplicar estilo Lista']")).not.toBeNull();
    expect(menu.querySelector("button[aria-label='Aplicar estilo Checklist']")).not.toBeNull();
    expect(menu.querySelector("button[aria-label='Adicionar checklist']")).toBeNull();
    expect(host.querySelector("[aria-label='Outros estilos de bloco']")).toBeNull();

    await act(async () => menu.querySelector("button[aria-label='Aplicar estilo Lista']").click());
    expect(host.querySelector("[data-block-type='bullet']")).not.toBeNull();
    await act(async () => menu.querySelector("button[aria-label='Aplicar estilo Checklist']").click());
    expect(host.querySelector("[data-block-type='check']")).not.toBeNull();
    await act(async () => quoteOption.click());
    expect(host.querySelector("[data-block-type='quote']")).not.toBeNull();
    await act(async () => quoteOption.click());
    expect(host.querySelector("[data-block-type='p']")).not.toBeNull();
    expect(host.querySelector("[data-block-type='quote']")).toBeNull();
  });

  it("applies and persists block alignment and indentation in the style panel", async () => {
    let saved;
    await renderEditor({ onSave: (value) => { saved = value; } });
    const editable = host.querySelector("[contenteditable='true'][data-block-id]");
    await act(async () => editable.focus());
    await act(async () => host.querySelector("button[aria-label='Abrir opções de estilo']").click());
    await act(async () => host.querySelector("button[aria-label^='Estilo:']").click());
    expect(host.querySelector("button[aria-label='Alinhar texto']")).toBeNull();
    await act(async () => host.querySelector("button[aria-label='Alinhar à direita']").click());
    await act(async () => host.querySelector("button[aria-label='Aumentar recuo']").click());

    expect(editable.style.textAlign).toBe("right");
    expect(host.querySelector("[data-block-type='p']").style.marginLeft).toBe("24px");
    await act(async () => host.querySelector("button[aria-label='Salvar alterações']").click());
    expect(saved.noteBlockStyles[0]).toMatchObject({
      type: "p",
      content: "texto selecionado",
      textAlign: "right",
      indent: 1,
    });

    await act(async () => root.unmount());
    host.remove();
    root = undefined;
    host = undefined;
    await renderEditor({
      initialNotes: saved.blocks[0].content,
      initialNoteBlockStyles: saved.noteBlockStyles,
    });
    expect(host.querySelector("[contenteditable='true'][data-block-id]").style.textAlign).toBe("right");
    expect(host.querySelector("[data-block-type='p']").style.marginLeft).toBe("24px");
  });

  it("deletes the focused block from the style toolbar before more actions", async () => {
    await renderEditor({ initialNotes: 'primeiro\nsegundo' });
    const editables = host.querySelectorAll("[contenteditable='true'][data-block-id]");
    await act(async () => editables[0].focus());
    await act(async () => host.querySelector("button[aria-label='Abrir opções de estilo']").click());

    const deleteButton = host.querySelector("button[aria-label='Excluir bloco']");
    const moreActionsButton = host.querySelector("button[aria-label='Mais ações']");
    expect(deleteButton).not.toBeNull();
    expect(deleteButton.compareDocumentPosition(moreActionsButton) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    await act(async () => host.querySelector("button[aria-label^='Estilo:']").click());
    expect(deleteButton.closest("#block-style-menu")).toBeNull();
    await act(async () => deleteButton.click());
    await act(async () => new Promise((resolve) => window.setTimeout(resolve, 30)));

    expect([...host.querySelectorAll("[contenteditable='true'][data-block-id]")].map((editable) => editable.textContent))
      .toEqual(['segundo']);
  });

  it("removes the selected block style from the more actions menu", async () => {
    await renderEditor({ initialNotes: '> citação' });
    await act(async () => host.querySelector("[contenteditable='true'][data-block-id]").focus());
    await act(async () => host.querySelector("button[aria-label='Abrir opções de estilo']").click());
    await act(async () => host.querySelector("button[aria-label='Mais ações']").click());
    const removeStyle = host.querySelector("button[aria-label='Remover estilo']");

    expect(removeStyle.disabled).toBe(false);
    await act(async () => removeStyle.click());
    expect(host.querySelector("[data-block-type='p']")).not.toBeNull();
    expect(host.querySelector("[data-block-type='quote']")).toBeNull();
  });

  it("offers five fonts and six sizes and saves typography with the block", async () => {
    let saved;
    await renderEditor({ onSave: (value) => { saved = value; } });
    const editable = host.querySelector("[contenteditable='true'][data-block-id]");
    await act(async () => host.querySelector("button[aria-label^='Estilizar bloco']").click());

    const size = host.querySelector("select[aria-label='Tamanho do texto']");
    const font = host.querySelector("select[aria-label='Fonte do texto']");
    expect(size.options).toHaveLength(6);
    expect([...size.options].map((option) => option.textContent)).toEqual(['10', '14', '18', '20', '22', '28']);
    expect(font.options).toHaveLength(5);
    expect(size.value).toBe("10");
    expect(editable.style.fontSize).toBe("10px");

    await act(async () => {
      size.value = "28";
      size.dispatchEvent(new Event("change", { bubbles: true }));
      font.value = "roboto";
      font.dispatchEvent(new Event("change", { bubbles: true }));
    });

    expect(editable.style.fontSize).toBe("28px");
    expect(editable.style.fontFamily).toBe("Roboto, Arial, sans-serif");
    await act(async () => host.querySelector("button[aria-label='Salvar alterações']").click());

    expect(saved.noteBlockStyles[0]).toMatchObject({
      type: 'p', content: 'texto selecionado', fontSize: 28, fontFamily: 'roboto',
    });
  });

  it("applies typography and alignment settings to every table cell", async () => {
    let saved;
    await renderEditor({
      initialNotes: '| A | B |\n| --- | --- |\n| C | D |',
      onSave: (value) => { saved = value; },
    });
    const cells = [...host.querySelectorAll("input[aria-label^='Linha']")];
    expect(cells).toHaveLength(4);

    await act(async () => host.querySelector("button[aria-label^='Estilizar bloco']").click());
    const size = host.querySelector("select[aria-label='Tamanho do texto']");
    const font = host.querySelector("select[aria-label='Fonte do texto']");
    expect(size.value).toBe("18");

    await act(async () => {
      size.value = "28";
      size.dispatchEvent(new Event("change", { bubbles: true }));
    });
    await act(async () => {
      font.value = "roboto";
      font.dispatchEvent(new Event("change", { bubbles: true }));
    });
    await act(async () => host.querySelector("button[aria-label='Alinhar à direita']").click());

    expect(host.querySelector("[data-block-type='table']")).not.toBeNull();
    expect(host.querySelectorAll("button[data-block-type]")).toHaveLength(0);
    for (const cell of cells) {
      expect(cell.style.fontSize).toBe("28px");
      expect(cell.style.fontFamily).toBe("Roboto, Arial, sans-serif");
      expect(cell.style.textAlign).toBe("right");
    }

    await act(async () => host.querySelector("button[aria-label='Salvar alterações']").click());
    expect(saved.noteBlockStyles[0]).toMatchObject({
      type: 'table',
      fontSize: 28,
      fontFamily: 'roboto',
      textAlign: 'right',
    });
  });

  it("stops adding columns once a table reaches six", async () => {
    const row = (cells) => `| ${cells.join(' | ')} |`;
    const notes = [
      row(['A', 'B', 'C', 'D', 'E']),
      row(['---', '---', '---', '---', '---']),
      row(['1', '2', '3', '4', '5']),
    ].join('\n');
    await renderEditor({ initialNotes: notes });

    const addColumn = host.querySelector("button[aria-label='Adicionar coluna']");
    await act(async () => addColumn.click());
    expect(host.querySelectorAll("input[aria-label^='Linha 1, coluna']")).toHaveLength(6);
    expect(addColumn.disabled).toBe(true);

    await act(async () => addColumn.click());
    expect(host.querySelectorAll("input[aria-label^='Linha 1, coluna']")).toHaveLength(6);
  });

  it("resizes table columns and rows by dragging their separators", async () => {
    let saved;
    await renderEditor({
      initialNotes: '| A | B |\n| --- | --- |\n| C | D |',
      onSave: (value) => { saved = value; },
    });
    const table = host.querySelector("table");
    Object.defineProperty(table, "getBoundingClientRect", { value: () => ({ width: 400 }) });

    const columnHandle = host.querySelector("[aria-label='Ajustar largura entre colunas 1 e 2']");
    Object.defineProperty(columnHandle, "setPointerCapture", { value: () => {} });
    await act(async () => {
      columnHandle.dispatchEvent(pointerEvent("pointerdown", { pointerId: 1, clientX: 100, clientY: 0 }));
      columnHandle.dispatchEvent(pointerEvent("pointermove", { pointerId: 1, clientX: 140, clientY: 0 }));
      columnHandle.dispatchEvent(pointerEvent("pointerup", { pointerId: 1, clientX: 140, clientY: 0 }));
    });
    expect([...table.querySelectorAll("col")].map((column) => column.style.width)).toEqual(["60%", "40%"]);

    const firstRow = table.querySelector("tbody tr");
    Object.defineProperty(firstRow, "getBoundingClientRect", { value: () => ({ height: 48 }) });
    const rowHandle = host.querySelector("[aria-label='Ajustar altura da linha 1']");
    Object.defineProperty(rowHandle, "setPointerCapture", { value: () => {} });
    await act(async () => {
      rowHandle.dispatchEvent(pointerEvent("pointerdown", { pointerId: 2, clientX: 0, clientY: 100 }));
      rowHandle.dispatchEvent(pointerEvent("pointermove", { pointerId: 2, clientX: 0, clientY: 130 }));
      rowHandle.dispatchEvent(pointerEvent("pointerup", { pointerId: 2, clientX: 0, clientY: 130 }));
    });
    expect(firstRow.style.height).toBe("78px");

    await act(async () => host.querySelector("button[aria-label='Salvar alterações']").click());
    expect(saved.noteBlockStyles[0]).toMatchObject({
      columnWidths: [60, 40],
      rowHeights: [78, 48],
    });
  });
});

describe("MarkdownEditor block order", () => {
  it("adds a block immediately after the selected block", async () => {
    await renderEditor({ initialNotes: 'primeiro\nselecionado\núltimo' });
    const editables = host.querySelectorAll("[contenteditable='true'][data-block-id]");

    await act(async () => editables[1].focus());
    await act(async () => host.querySelector("button[aria-label='Adicionar bloco']").click());
    await act(async () => new Promise((resolve) => window.setTimeout(resolve, 30)));

    expect([...host.querySelectorAll("[contenteditable='true'][data-block-id]")].map((editable) => editable.textContent))
      .toEqual(['primeiro', 'selecionado', '', 'último']);
  });

  it("moves a block with the adjacent toolbar movement buttons", async () => {
    await renderEditor({ initialNotes: 'primeiro\nselecionado\núltimo' });
    const editables = host.querySelectorAll("[contenteditable='true'][data-block-id]");

    await act(async () => editables[1].focus());
    await act(async () => host.querySelector("button[aria-label='Abrir opções de estilo']").click());
    const moveUp = host.querySelector("button[aria-label='Mover bloco para cima']");
    const moveDown = host.querySelector("button[aria-label='Mover bloco para baixo']");
    expect(moveUp).not.toBeNull();
    expect(moveDown).not.toBeNull();
    expect(moveUp.disabled).toBe(false);
    expect(moveUp.nextElementSibling).toBe(moveDown);

    await act(async () => moveDown.click());
    expect([...host.querySelectorAll("[contenteditable='true'][data-block-id]")].map((editable) => editable.textContent))
      .toEqual(['primeiro', 'último', 'selecionado']);
    expect(moveDown.disabled).toBe(true);

    await act(async () => moveUp.click());
    expect([...host.querySelectorAll("[contenteditable='true'][data-block-id]")].map((editable) => editable.textContent))
      .toEqual(['primeiro', 'selecionado', 'último']);
  });
});
