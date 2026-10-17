export const RULE_TRIGGERS = [
  'manual',
  'focus_start',
  'focus_end',
  'focus_elapsed',
  'cycle_focus_count',
  'break_end',
];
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
    afterFocuses = 1,
  } = data;

  if (typeof name !== 'string' || !name.trim()) {
    throw new Error('Rule requires a valid name');
  }
  if (!RULE_TRIGGERS.includes(trigger)) throw new Error('Gatilho inválido');
  if (!RULE_ACTIONS.includes(action)) throw new Error('Ação inválida');
  if (trigger === 'focus_elapsed' && (!Number.isInteger(Number(afterMinutes)) || Number(afterMinutes) < 1 || Number(afterMinutes) > 480)) {
    throw new Error('Tempo do gatilho deve estar entre 1 e 480 minutos');
  }
  if (trigger === 'cycle_focus_count' && (
    !Number.isInteger(Number(afterFocuses))
    || Number(afterFocuses) < 1
    || Number(afterFocuses) > 12
  )) {
    throw new Error('A quantidade de focos deve estar entre 1 e 12');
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
    afterFocuses: trigger === 'cycle_focus_count' ? Number(afterFocuses) : null,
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
  if (!event || !RULE_TRIGGERS.includes(event.type) || event.type === 'manual') return [];

  const isCycleTrigger = event.type === 'cycle_focus_count' || event.type === 'break_end';

  return rules.filter((rule) => (
    rule.enabled
    && rule.trigger === event.type
    && (event.type !== 'focus_elapsed' || (Number.isFinite(event.elapsedSeconds) && event.elapsedSeconds >= Number(rule.afterMinutes) * 60))
    && (event.type !== 'cycle_focus_count' || (
      event.completedFocusCount >= Number(rule.afterFocuses)
      && event.completedFocusCount % Number(rule.afterFocuses) === 0
    ))
    && (!isCycleTrigger || rule.category === 'Todas')
    && (!rule.category || rule.category === 'Todas' || rule.category === event.category)
  ));
}

export function cycleRuleEntries(rules, history) {
  const counters = new Map();
  const entries = [];

  [...history].reverse().forEach((event) => {
    if (!event || event.status !== 'completed') return;

    const routineKey = event.routineId || 'default';
    let type;
    let completedFocusCount = counters.get(routineKey) || 0;

    if (event.type === 'focus') {
      completedFocusCount += 1;
      counters.set(routineKey, completedFocusCount);
      type = 'cycle_focus_count';
    } else if (event.type === 'break') {
      type = 'break_end';
    } else {
      return;
    }

    const matches = matchingRules(rules, {
      type,
      category: 'Todas',
      completedFocusCount,
    });

    entries.push(...matches.map((rule) => ({
      id: `${event.id}:${rule.id}`,
      ruleId: rule.id,
      ruleName: rule.name,
      eventType: type,
      category: 'Todas',
      action: rule.action,
      message: rule.description || rule.name,
      status: 'shown',
      createdAt: event.timestamp,
    })));
  });

  return entries;
}
