export function focusFinishedNotice(timer, now = Date.now()) {
  if (
    !timer?.finished
    || !timer.sessionId
    || timer.phase === 'break'
    || timer.selection?.category === 'Descanso'
  ) return null;

  const minutes = Math.round((Number(timer.totalDuration) || 0) / 60);
  const activity = timer.selection?.category || timer.selection?.focusName || 'sua atividade';
  return {
    id: `focus:${timer.sessionId}`,
    category: 'focus',
    accentColor: timer.selection?.focusColor || timer.selection?.color || null,
    focusName: timer.selection?.focusName || null,
    goal: timer.selection?.category || null,
    goalColor: timer.selection?.goalColor || null,
    title: 'Sessão de foco concluída',
    message: `${minutes > 0 ? `${minutes} min de foco` : 'Seu foco'} em ${String(activity).slice(0, 80)}. Registre seu progresso ou escolha o próximo passo.`,
    requiresConfirmation: true,
    createdAt: now,
    read: false,
    dismissed: false,
  };
}

export function ruleEventNotice(event, now = Date.now()) {
  if (!event?.id || event.status !== 'shown') return null;
  const title = event.ruleName || 'Regra pessoal';
  return {
    id: `habit:${event.id}`,
    ruleEventId: event.id,
    category: 'habits',
    action: event.action,
    focusName: event.focusName || null,
    focusIcon: event.focusIcon || null,
    goal: event.category || null,
    accentColor: event.focusColor || null,
    goalColor: event.goalColor || null,
    title: `Regra: ${String(title).slice(0, 90)}`,
    message: String(event.message || 'Confira a regra pendente em Hábitos.').slice(0, 280),
    createdAt: Number.isFinite(event.createdAt) ? event.createdAt : now,
    read: false,
    dismissed: false,
  };
}

export function ruleSavedNotice(rule, action = 'created', now = Date.now()) {
  if (!rule?.name) return null;
  const verb = action === 'updated' ? 'atualizada' : 'criada';
  return {
    id: `habits:rule:${action}:${String(rule.id || rule.name).slice(0, 90)}`,
    category: 'habits',
    title: `Regra ${verb}`,
    message: `A regra “${String(rule.name).slice(0, 90)}” está disponível em Regras.`,
    createdAt: now,
    read: false,
    dismissed: false,
  };
}

export function journalReminderNotice(entries, today = new Date(), enabled = false) {
  if (!enabled) return null;
  const day = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  if (!Number.isFinite(day)) return null;
  const records = Array.isArray(entries) ? entries : [];
  const hasEntryToday = records.some((entry) => {
    const stamp = new Date(entry.updatedAt || entry.createdAt || 0).getTime();
    return Number.isFinite(stamp) && stamp >= day;
  });
  if (hasEntryToday) return null;
  return {
    id: `journal:review:${new Date(day).toISOString().slice(0, 10)}`,
    category: 'journal',
    title: 'Momento de reflexão',
    message: 'Você ainda não registrou uma anotação hoje. Abra o Diário quando quiser.',
    createdAt: today.getTime(),
    read: false,
    dismissed: false,
  };
}

export function careerJobNotice(job, relevance, at = Date.now()) {
  if (!job || job.source !== 'community' || !job.id || !relevance || relevance.score <= 0) {
    return null;
  }
  return {
    id: `career:job:${String(job.id).slice(0, 90)}`,
    category: 'career',
    title: `Oportunidade: ${String(job.title || 'nova vaga').slice(0, 80)}`,
    message: `${String(job.company || 'Empresa não informada').slice(0, 70)} · Confira a compatibilidade e os requisitos antes de decidir.`,
    createdAt: at,
    read: false,
    dismissed: false,
  };
}
