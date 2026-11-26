import React from 'react';
import { createPlanItem, toggleCompleted } from '../models/plan.js';
import { useStored } from '../hooks/useStored.js';
import MarkdownEditor, { blocksToMarkdown } from '../components/MarkdownEditor.jsx';

const priorityLabel = (priority) => ({ alta: 'Alta', media: 'Média', baixa: 'Baixa' }[priority] || 'Média');
const repeatLabel = (repeat) => ({ diaria: 'todo dia', semanal: 'toda semana', mensal: 'todo mês' }[repeat] || repeat);
const formatDate = (date) => new Date(`${date}T12:00:00`)
  .toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' });

export default function NoteEditor({ taskId, onClose }) {
  const [planItems, setPlanItems] = useStored('plan-items', []);
  const task = (Array.isArray(planItems) ? planItems : []).find((item) => item.id === taskId);
  // Valores iniciais congelados por tarefa: salvar não pode recarregar o editor.
  const initial = React.useRef(null);
  if (task && initial.current?.id !== task.id) {
    initial.current = {
      id: task.id,
      notes: task.notes || '',
      headerColor: task.headerColor,
      titleIcon: task.titleIcon,
      title: task.title,
      tags: task.tags || [],
      attachments: task.attachments || [],
    };
  }

  const handleSave = React.useCallback(({ title, blocks, headerColor, titleIcon, tags, attachments }) => {
    setPlanItems((current) => {
      const list = Array.isArray(current) ? current : [];
      return list.map((item) => (item.id === taskId
        ? createPlanItem({ ...item, title, notes: blocksToMarkdown(blocks), headerColor, titleIcon, tags, attachments })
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

  const meta = [
    { label: task.completed ? 'concluída' : 'pendente', variant: task.completed ? 'purple' : 'orange' },
    { label: priorityLabel(task.priority).toLocaleLowerCase('pt-BR'), variant: { alta: 'red', media: 'yellow', baixa: 'green' }[task.priority] || 'yellow' },
    ...(task.targetMinutes ? [{ label: `${task.targetMinutes} min`, variant: 'zinc' }] : []),
    ...(task.date ? [{ label: formatDate(task.date), variant: 'zinc', kind: 'date' }] : []),
    ...(task.repeat ? [{ label: `↺ ${repeatLabel(task.repeat)}`, variant: 'blue' }] : []),
    ...((task.tags || []).map((tag) => ({ label: `#${tag}`, variant: 'zinc', kind: 'tag' }))),
  ];

  return (
    <MarkdownEditor
      key={task.id}
      taskTitle={initial.current.title}
      taskMeta={meta}
      initialNotes={initial.current.notes}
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
