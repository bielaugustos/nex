import { createPlanItem, localDate } from '../models/plan.js';

export const EDITOR_GUIDE_TASK_ID = 'nexo-editor-guide-v1';
export const EDITOR_GUIDE_TITLE = 'aprender a usar o editor de texto';
export const EDITOR_GUIDE_NOTES = `# guia rápido do editor de texto

esta nota explica os principais recursos do editor.

## editar e formatar
- toque ou clique no texto para editar o bloco.
- abra **aa** para escolher título, cabeçalho, subtítulo, corpo ou estilo fixo.
- selecione um trecho e use negrito, itálico, sublinhado ou tachado na barra.
- use **alinhar texto** para alinhar o bloco à esquerda, ao centro, à direita ou justificar.

## organizar blocos
- use os seis pontos ao lado de um bloco para abrir suas opções.
- em **mais ações**, escolha lista, checklist ou citação; também é possível remover o estilo.
- use **+** para adicionar outro bloco ao documento.

## salvar
o indicador no cabeçalho mostra o estado do salvamento. toque nele para salvar as alterações.`;

const LEGACY_GUIDE_TITLE = 'Aprender a usar o editor de texto';
const EDITOR_GUIDE_NOTE_BLOCK_STYLES = EDITOR_GUIDE_NOTES.split('\n').map((line) => {
  const trimmed = line.trim();
  const listItem = trimmed.match(/^[-*•]\s+(.*)$/);
  if (listItem) return { type: 'bullet', content: listItem[1], textStyle: 'p', fontSize: 10 };
  const heading = trimmed.match(/^(#{1,3})\s*(.*)$/);
  if (heading) return { type: `h${heading[1].length}`, content: heading[2] };
  return { type: 'p', content: line };
});

export function createEditorGuideTask() {
  return createPlanItem({
    id: EDITOR_GUIDE_TASK_ID,
    title: EDITOR_GUIDE_TITLE,
    date: localDate(),
    targetMinutes: null,
    priority: 'media',
    notes: EDITOR_GUIDE_NOTES,
    noteBlockStyles: EDITOR_GUIDE_NOTE_BLOCK_STYLES,
  });
}

export function normalizeEditorGuideTask(task) {
  if (task?.id !== EDITOR_GUIDE_TASK_ID) return task;
  const hasGuideNotes = typeof task.notes === 'string'
    && task.notes.toLocaleLowerCase('pt-BR') === EDITOR_GUIDE_NOTES;
  const updateTitle = task.title === LEGACY_GUIDE_TITLE;
  const updateNotes = hasGuideNotes && task.notes !== EDITOR_GUIDE_NOTES;
  const existingStyles = Array.isArray(task.noteBlockStyles) ? task.noteBlockStyles : [];
  const updateListStyles = hasGuideNotes && EDITOR_GUIDE_NOTE_BLOCK_STYLES.some((style, index) => (
    style.type === 'bullet'
    && (existingStyles[index]?.type !== style.type
      || existingStyles[index]?.content !== style.content
      || existingStyles[index]?.textStyle !== 'p'
      || existingStyles[index]?.fontSize !== 10)
  ));
  if (!updateTitle && !updateNotes && !updateListStyles) return task;

  return {
    ...task,
    ...(updateTitle ? { title: EDITOR_GUIDE_TITLE } : {}),
    ...(updateNotes ? { notes: EDITOR_GUIDE_NOTES } : {}),
    ...(updateListStyles ? {
      noteBlockStyles: EDITOR_GUIDE_NOTE_BLOCK_STYLES.map((style, index) => {
        const currentStyle = existingStyles[index];
        if (style.type !== 'bullet') {
          return currentStyle?.type === style.type && currentStyle?.content === style.content
            ? currentStyle
            : style;
        }
        return currentStyle?.type === style.type && currentStyle?.content === style.content
          ? { ...currentStyle, textStyle: 'p', fontSize: 10 }
          : style;
      }),
    } : {}),
  };
}

export function normalizeEditorGuideTasks(items) {
  if (!Array.isArray(items)) return items;
  let changed = false;
  const next = items.map((item) => {
    const normalized = normalizeEditorGuideTask(item);
    if (normalized !== item) changed = true;
    return normalized;
  });
  return changed ? next : items;
}

export function ensureEditorGuideTask(items) {
  const current = Array.isArray(items) ? items : [];
  if (!current.some((item) => item?.id === EDITOR_GUIDE_TASK_ID)) {
    return [...current, createEditorGuideTask()];
  }
  return normalizeEditorGuideTasks(current);
}
