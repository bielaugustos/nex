const priorityLabel = (priority) => ({ alta: 'Alta', media: 'Média', baixa: 'Baixa' }[priority] || 'Média');
const repeatLabel = (repeat) => ({ diaria: 'todo dia', semanal: 'toda semana', mensal: 'todo mês' }[repeat] || repeat);
const formatDate = (date) => new Date(`${date}T12:00:00`)
  .toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' });

export function planItemMeta(task) {
  return [
    { label: task.completed ? 'concluída' : 'pendente', variant: task.completed ? 'purple' : 'orange' },
    { label: priorityLabel(task.priority).toLocaleLowerCase('pt-BR'), variant: { alta: 'red', media: 'yellow', baixa: 'green' }[task.priority] || 'yellow' },
    ...(task.targetMinutes ? [{ label: `${task.targetMinutes} min`, variant: 'zinc' }] : []),
    ...(task.date ? [{ label: formatDate(task.date), variant: 'zinc', kind: 'date' }] : []),
    ...(task.repeat ? [{ label: `↺ ${repeatLabel(task.repeat)}`, variant: 'blue' }] : []),
    ...((Array.isArray(task.tags) ? task.tags : []).map((tag) => ({ label: `#${tag}`, variant: 'zinc', kind: 'tag' }))),
  ];
}
