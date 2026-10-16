export const RULE_TRIGGERS = ['manual', 'focus_start', 'focus_end'];
export const RULE_ACTIONS = ['reminder', 'checklist'];

export function createRule(data) {
  const {
    id,
    name,
    description = '',
    enabled = true,
    icon = 'bell',
    category = 'Todas',
    trigger = 'focus_start',
    action = 'reminder',
  } = data;

  if (typeof name !== 'string' || !name.trim()) {
    throw new Error('Rule requires a valid name');
  }
  if (!RULE_TRIGGERS.includes(trigger)) throw new Error('Gatilho inválido');
  if (!RULE_ACTIONS.includes(action)) throw new Error('Ação inválida');

  return {
    id: id ?? (globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`),
    name: name.trim(),
    description: String(description).trim(),
    enabled: Boolean(enabled),
    icon: ['bell', 'music'].includes(icon) ? icon : 'bell',
    category,
    trigger,
    action,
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

export function matchingRules(rules, event) {
  if (!event || !['focus_start', 'focus_end'].includes(event.type)) return [];

  return rules.filter((rule) => (
    rule.enabled
    && rule.trigger === event.type
    && (!rule.category || rule.category === 'Todas' || rule.category === event.category)
  ));
}
