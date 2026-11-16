import { createDiaryEntry } from './diaryEntries.js';
import { createPlanItem } from '../models/plan.js';
import { createRule } from '../models/habit.js';

const WEEKDAYS = {
  domingo: 0,
  segunda: 1,
  'segunda-feira': 1,
  terça: 2,
  'terça-feira': 2,
  quarta: 3,
  'quarta-feira': 3,
  quinta: 4,
  'quinta-feira': 4,
  sexta: 5,
  'sexta-feira': 5,
  sábado: 6,
  sabado: 6,
};

const stripAccents = (value) => String(value || '')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLocaleLowerCase('pt-BR');

const operationId = (intent, sourceText) => {
  const input = `${intent}:${sourceText.trim()}`;
  let hash = 2166136261;
  for (let index = 0; index < input.length; index += 1) {
    hash ^= input.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return `assistant-${(hash >>> 0).toString(36)}`;
};

const quotedText = (text) => text.match(/["“]([^"”]+)["”]/)?.[1]?.trim() || '';

function resolveDate(text, now) {
  const normalized = stripAccents(text);
  const base = new Date(now);
  if (/\bamanha\b/.test(normalized)) base.setDate(base.getDate() + 1);
  else if (!/\bhoje\b/.test(normalized)) {
    const weekday = Object.entries(WEEKDAYS).find(([name]) => normalized.includes(name));
    if (weekday) {
      const offset = (weekday[1] - base.getDay() + 7) % 7 || 7;
      base.setDate(base.getDate() + offset);
    } else {
      return '';
    }
  }
  return `${base.getFullYear()}-${String(base.getMonth() + 1).padStart(2, '0')}-${String(base.getDate()).padStart(2, '0')}`;
}

function resolveTime(text) {
  const match = text.match(/\b([01]?\d|2[0-3])(?:h|:)([0-5]\d)?\b/i);
  if (!match) return '';
  return `${String(Number(match[1])).padStart(2, '0')}:${match[2] || '00'}`;
}

function resolveMinutes(text) {
  const match = text.match(/\b(\d{1,3})\s*(?:minutos?|min)\b/i);
  return match ? Number(match[1]) : 25;
}

function focusTitle(text) {
  return text
    .replace(/^(?:quero\s+)?(?:criar|crie|agendar|planejar)\s+(?:um\s+)?foco\s*/i, '')
    .replace(/^(?:de|para)\s+/i, '')
    .replace(/(?:hoje|amanhã|amanha|segunda(?:-feira)?|terça(?:-feira)?|terca(?:-feira)?|quarta(?:-feira)?|quinta(?:-feira)?|sexta(?:-feira)?|sábado|sabado)/gi, '')
    .replace(/\s+[01]?\d(?::[0-5]\d|h(?:[0-5]\d?)?)/gi, '')
    .replace(/\b\d{1,3}\s*(?:minutos?|min)\b/gi, '')
    .replace(/(?:às|as|por)/gi, '')
    .trim()
    .replace(/\s+/g, ' ');
}

function parseFocus(text, now) {
  const title = focusTitle(text);
  const fields = {
    title,
    date: resolveDate(text, now),
    startTime: resolveTime(text),
    targetMinutes: resolveMinutes(text),
    priority: 'media',
  };
  const missing = [];
  if (!title) missing.push('title');
  if (!fields.date) missing.push('date');
  if (!fields.startTime) missing.push('startTime');
  return {
    intent: 'focus.create',
    fields,
    missing,
    preview: missing.length
      ? `Criar foco "${title || 'sem título'}". Falta informar: ${missing.join(', ')}.`
      : `Criar foco "${title}" em ${fields.date} às ${fields.startTime}, por ${fields.targetMinutes} minutos.`,
  };
}

function parseNote(text) {
  const body = quotedText(text)
    || text.replace(/^.*?\b(?:nota|anotação)\b\s*/i, '').trim();
  const titleMatch = text.match(/\b(?:chamada|com o título|titulo)\s+["“]?([^"”]+?)["”]?(?:\s+com\s+o\s+texto|\s+com\s+texto|$)/i);
  const title = titleMatch?.[1]?.trim() || 'Nota offline';
  return {
    intent: 'note.create',
    fields: { title, body },
    missing: body ? [] : ['body'],
    preview: body ? `Criar nota "${title}" com o texto "${body}".` : 'Falta informar o texto da nota.',
  };
}

function parseRule(text) {
  const description = quotedText(text)
    || text.match(/\b(?:diga|mostrar|mostre|aviso)\s+(.+)$/i)?.[1]?.trim()
    || '';
  return {
    intent: 'rule.create_focus_start_confirmation',
    fields: {
      name: 'Confirmação ao iniciar foco',
      description,
      category: 'Todas',
      trigger: 'focus_start',
      action: 'reminder',
    },
    missing: description ? [] : ['description'],
    preview: description
      ? `Ao iniciar qualquer foco, mostrar o aviso "${description}" para confirmação.`
      : 'Falta informar a mensagem do aviso.',
  };
}

export function parseOfflineCommand(sourceText, now = new Date()) {
  const text = String(sourceText || '').trim();
  if (!text) return { intent: null, fields: {}, missing: [], preview: '', sourceText: text };
  const normalized = stripAccents(text);
  let parsed;
  if (/\b(regra|notificacao|notificação)\b/.test(normalized) && /\b(iniciar|inicio|comecar|começar)\b/.test(normalized)) {
    parsed = parseRule(text);
  } else if (/\b(nota|anotacao|anotação)\b/.test(normalized)) {
    parsed = parseNote(text);
  } else if (/\b(criar|crie|agendar|planejar)\b/.test(normalized) && /\bfoco\b/.test(normalized)) {
    parsed = parseFocus(text, now);
  } else {
    return {
      intent: null,
      fields: {},
      missing: [],
      preview: 'Comando não reconhecido. Tente criar um foco, uma nota ou uma regra.',
      sourceText: text,
    };
  }
  return {
    ...parsed,
    sourceText: text,
    status: parsed.missing.length ? 'collecting' : 'ready',
    operationId: operationId(parsed.intent, text),
  };
}

export function confirmOfflineDraft(draft) {
  if (!draft || draft.status !== 'ready') {
    return { ...draft, status: 'collecting' };
  }
  return { ...draft, status: 'confirmed' };
}

export async function executeOfflineDraft(draft, adapters) {
  if (!draft || draft.status !== 'confirmed') {
    return { ok: false, code: 'not_confirmed', message: 'Confirme a prévia antes de executar.' };
  }
  const handler = adapters?.[draft.intent];
  if (typeof handler !== 'function') {
    return { ok: false, code: 'unsupported', message: `Ação não suportada: ${draft.intent}.` };
  }
  try {
    const result = await handler(draft.fields, draft.operationId);
    return { ok: true, ...result, status: 'executed' };
  } catch (error) {
    return { ok: false, code: 'execution_failed', message: error instanceof Error ? error.message : 'Falha ao executar.' };
  }
}

export function createOfflineAssistantAdapters({
  setPlanItems,
  setEntries,
  addRule,
  now = Date.now(),
}) {
  const seen = new Set();
  const once = (id, callback) => {
    if (seen.has(id)) return { id, message: 'Ação já executada.' };
    seen.add(id);
    return callback();
  };
  return {
    'focus.create': (fields, id) => once(id, () => {
      const item = createPlanItem({
        ...fields,
        notes: '',
        tags: [],
        repeat: null,
        subtasks: [],
      });
      setPlanItems((previous) => [...(Array.isArray(previous) ? previous : []), item]);
      return { id: item.id, message: 'Foco planejado localmente.' };
    }),
    'note.create': (fields, id) => once(id, () => {
      const entry = createDiaryEntry(fields, now);
      setEntries((previous) => [entry, ...(Array.isArray(previous) ? previous : [])]);
      return { id: entry.id, message: 'Nota criada localmente.' };
    }),
    rule_create_focus_start_confirmation: () => ({ id: null, message: 'Ação inválida.' }),
    'rule.create_focus_start_confirmation': (fields, id) => once(id, () => {
      const rule = createRule(fields);
      const storedRule = addRule(
        rule.name,
        rule.description,
        rule.category,
        rule.trigger,
        rule.action,
        rule.afterMinutes,
        rule.afterFocuses,
      );
      return { id: storedRule?.id || rule.id, message: 'Regra criada localmente.' };
    }),
  };
}
