export function selectReadingTask(items, today) {
  const linked = (Array.isArray(items) ? items : []).filter(item => item?.book);
  return linked.find(item => item.date === today)
    || [...linked].reverse().find(item => !item.completed && (!item.date || item.date <= today))
    || null;
}
