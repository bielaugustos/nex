export const RULE_TRIGGERS = ['manual', 'focus_start', 'focus_end', 'focus_elapsed'];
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
    afterMinutes = 25,
  } = data;

  if (typeof name !== 'string' || !name.trim()) {
    throw new Error('Rule requires a valid name');
  }
  if (!RULE_TRIGGERS.includes(trigger)) throw new Error('Gatilho inválido');
  if (!RULE_ACTIONS.includes(action)) throw new Error('Ação inválida');
  if (trigger === 'focus_elapsed' && (!Number.isInteger(Number(afterMinutes)) || Number(afterMinutes) < 1 || Number(afterMinutes) > 480)) {
    throw new Error('Tempo do gatilho deve estar entre 1 e 480 minutos');
  }

  return {
    id: id ?? (globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`),
    name: name.trim(),
    description: String(description).trim(),
    enabled: Boolean(enabled),
    icon: ['bell', 'music'].includes(icon) ? icon : 'bell',
    category,
    trigger,
    action,
    afterMinutes: trigger === 'focus_elapsed' ? Number(afterMinutes) : null,
  };
}

export function toggleRule(rules, id) {
  return rules.map((r) =>
    r.id === id ? { ...r, enabled: !r.enabled } : r
  );
}

export function updateRule(rules, id, changes) {
  return rules.map((rule) => (
    rule.id === id
      ? createRule({ ...rule, ...changes, id: rule.id, enabled: rule.enabled })
      : rule
  ));
}

export function appendRuleEvents(events, newEvents) {
  const ids = new Set(events.map((event) => event.id));
  const uniqueNewEvents = newEvents.filter((event) => {
    if (ids.has(event.id)) return false;
    ids.add(event.id);
    return true;
  });
  return [...uniqueNewEvents, ...events].slice(0, 300);
}

export function getPendingRuleEvents(events) {
  return events
    .map((event, index) => ({ event, index }))
    .filter(({ event }) => event.status === 'shown')
    .sort((a, b) => {
      const creationOrder = Number(a.event.createdAt) - Number(b.event.createdAt);
      return creationOrder || a.index - b.index;
    })
    .map(({ event }) => event);
}

export function getActiveRules(rules) {
  return rules.filter((r) => r.enabled);
}

export function matchingRules(rules, event) {
  if (!event || !['focus_start', 'focus_end', 'focus_elapsed'].includes(event.type)) return [];

  return rules.filter((rule) => (
    rule.enabled
    && rule.trigger === event.type
    && (event.type !== 'focus_elapsed' || (Number.isFinite(event.elapsedSeconds) && event.elapsedSeconds >= Number(rule.afterMinutes) * 60))
    && (!rule.category || rule.category === 'Todas' || rule.category === event.category)
  ));
}
