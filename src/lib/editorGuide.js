import { createPlanItem, localDate } from '../models/plan.js';

export const EDITOR_GUIDE_TASK_ID = 'nexo-editor-guide-v1';
export const EDITOR_GUIDE_TITLE = 'aprender a usar o editor de texto';
export const EDITOR_GUIDE_NOTES = `# guia completo do editor de texto

este guia acompanha os recursos atuais do editor.

## título e salvamento
- toque no título para editar o nome da tarefa ou da página.
- use o botão ao lado do título para escolher um ícone e uma cor de cabeçalho; **sem cor** remove o fundo.
- use **desfazer** e **refazer** no cabeçalho para revisar alterações recentes.
- as alterações são salvas automaticamente após uma pausa; em tarefas, **salvar** também grava imediatamente.
- em páginas, use **exportar .md** no cabeçalho para baixar a página ou a nota vinculada como markdown.

## escrever e formatar
- toque em um bloco para editar seu texto; use **+** para inserir um bloco logo depois dele.
- selecione um trecho e use **negrito**, *itálico*, sublinhado ou tachado na barra de estilos.
- abra **aa** para escolher título, cabeçalho, subtítulo, corpo ou estilo fixo.
- ajuste tamanho e fonte; use alinhamento e recuo para organizar cada bloco.
- escolha cores de texto e de fundo; o controle deslizante ajusta a opacidade do fundo.
- use os seis pontos ao lado do bloco para abrir opções; **ocultar seis pontos** esconde esses controles.
- na barra, use as setas para mover o bloco e **mais ações** para aplicar lista, checklist ou citação.
- em **mais ações**, também é possível inserir tabela, abrir etiquetas e anexos, remover o estilo ou fechar a barra.

## tabelas
- insira uma tabela em **mais ações** e edite cada célula diretamente.
- adicione ou remova linhas e colunas; cada tabela aceita até seis colunas.
- arraste os separadores para ajustar a largura das colunas e a altura das linhas.
- para redimensionar pelo teclado, foque um separador e use as setas: esquerda/direita nas colunas, cima/baixo nas linhas.
- os controles de tamanho, fonte, alinhamento e cor em **aa** formatam todas as células da tabela.`;

const LEGACY_GUIDE_TITLE = 'Aprender a usar o editor de texto';
const LEGACY_EDITOR_GUIDE_NOTES = `# guia rápido do editor de texto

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
  const normalizedNotes = typeof task.notes === 'string' ? task.notes.toLocaleLowerCase('pt-BR') : '';
  const hasGuideNotes = normalizedNotes === EDITOR_GUIDE_NOTES;
  const hasLegacyGuideNotes = normalizedNotes === LEGACY_EDITOR_GUIDE_NOTES;
  const updateTitle = task.title === LEGACY_GUIDE_TITLE;
  const updateNotes = (hasGuideNotes || hasLegacyGuideNotes) && task.notes !== EDITOR_GUIDE_NOTES;
  const existingStyles = Array.isArray(task.noteBlockStyles) ? task.noteBlockStyles : [];
  const updateListStyles = hasLegacyGuideNotes || (hasGuideNotes && EDITOR_GUIDE_NOTE_BLOCK_STYLES.some((style, index) => (
    style.type === 'bullet'
    && (existingStyles[index]?.type !== style.type
      || existingStyles[index]?.content !== style.content
      || existingStyles[index]?.textStyle !== 'p'
      || existingStyles[index]?.fontSize !== 10)
  )));
  if (!updateTitle && !updateNotes && !updateListStyles) return task;

  return {
    ...task,
    ...(updateTitle ? { title: EDITOR_GUIDE_TITLE } : {}),
    ...(updateNotes ? { notes: EDITOR_GUIDE_NOTES } : {}),
    ...(updateListStyles ? {
      noteBlockStyles: hasLegacyGuideNotes ? EDITOR_GUIDE_NOTE_BLOCK_STYLES : EDITOR_GUIDE_NOTE_BLOCK_STYLES.map((style, index) => {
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
