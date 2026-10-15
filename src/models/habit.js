export function createRule(data) {
  const {
    id,
    name,
    description = '',
    enabled = true,
    icon = 'bell',
  } = data;

  if (!name || typeof name !== 'string') {
    throw new Error('Rule requires a valid name');
  }

  return {
    id: id || Date.now(),
    name: name.trim(),
    description: description.trim(),
    enabled: Boolean(enabled),
    icon: ['bell', 'music'].includes(icon) ? icon : 'bell',
  };
}

export function toggleRule(rules, id) {
  return rules.map((r) =>
    r.id === id ? { ...r, enabled: !r.enabled } : r
  );
}

export function getActiveRules(rules) {
  return rules.filter((r) => r.enabled);
}
