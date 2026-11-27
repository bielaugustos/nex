import React from 'react';
import { createPlanItem, toggleCompleted } from '../models/plan.js';
import { planItemMeta } from '../lib/planItemMeta.js';
import { useStored } from '../hooks/useStored.js';
import MarkdownEditor, { blocksToMarkdown } from '../components/MarkdownEditor.jsx';

export default function NoteEditor({ taskId, onClose }) {
  const [planItems, setPlanItems] = useStored('plan-items', []);
  const task = (Array.isArray(planItems) ? planItems : []).find((item) => item.id === taskId);
  // Valores iniciais congelados por tarefa: salvar não pode recarregar o editor.
  const initial = React.useRef(null);
  if (task && initial.current?.id !== task.id) {
    initial.current = {
      id: task.id,
      notes: task.notes || '',
      noteBlockStyles: task.noteBlockStyles || [],
      headerColor: task.headerColor,
      titleIcon: task.titleIcon,
      title: task.title,
      tags: task.tags || [],
      attachments: task.attachments || [],
    };
  }

  const handleSave = React.useCallback(({ title, blocks, noteBlockStyles, headerColor, titleIcon, tags, attachments }) => {
    setPlanItems((current) => {
      const list = Array.isArray(current) ? current : [];
      return list.map((item) => (item.id === taskId
        ? createPlanItem({ ...item, title, notes: blocksToMarkdown(blocks), noteBlockStyles, headerColor, titleIcon, tags, attachments })
        : item));
    });
  }, [setPlanItems, taskId]);

  if (!task) {
    return (
      <div role="alert" style={{ padding: 24, color: '#f4f4f5' }}>
        <p>Tarefa não encontrada.</p>
        <button type="button" onClick={onClose}>Voltar para notas</button>
      </div>
    );
  }

  return (
    <MarkdownEditor
      key={task.id}
      taskTitle={initial.current.title}
      taskMeta={planItemMeta(task)}
      initialNotes={initial.current.notes}
      initialNoteBlockStyles={initial.current.noteBlockStyles}
      initialHeaderColor={initial.current.headerColor}
      initialTitleIcon={initial.current.titleIcon}
      initialTags={initial.current.tags}
      initialAttachments={initial.current.attachments}
      taskCompleted={Boolean(task.completed)}
      onToggleCompleted={() => setPlanItems((current) => toggleCompleted(current, task.id))}
      onBack={onClose}
      onSave={handleSave}
    />
  );
}
