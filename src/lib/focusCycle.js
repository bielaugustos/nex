export function breakSeconds(minutes) {
  const value = Number(minutes);
  if (!Number.isInteger(value) || value < 1 || value > 60) {
    throw new Error('Descanso entre 1 e 60 minutos');
  }
  return value * 60;
}

export const ROUTINE_PRESETS = Object.freeze({
  classic: {
    label: 'Clássico',
    focusMinutes: 25,
    shortBreakMinutes: 5,
    longBreakMinutes: 15,
    focusCount: 4,
  },
  extended: {
    label: 'Profundo',
    focusMinutes: 50,
    shortBreakMinutes: 10,
    longBreakMinutes: 20,
    focusCount: 3,
  },
  regular: {
    label: 'Regular',
    focusMinutes: 20,
    shortBreakMinutes: 5,
    longBreakMinutes: 0,
    focusCount: 3,
  },
});

export function normalizeRoutine(input = ROUTINE_PRESETS.classic) {
  const defaults = ROUTINE_PRESETS.classic;
  const result = Object.fromEntries(
    ['focusMinutes', 'shortBreakMinutes', 'longBreakMinutes', 'focusCount']
      .map((key) => [key, Number(input?.[key] ?? defaults[key])]),
  );
  const limits = {
    focusMinutes: 480,
    shortBreakMinutes: 60,
    longBreakMinutes: 60,
    focusCount: 10,
  };
  if (Object.entries(result).some(([key, value]) => (
    !Number.isInteger(value) || value < (key === 'focusMinutes' || key === 'focusCount' ? 1 : 0) || value > limits[key]
  ))) {
    throw new Error('Configuração de rotina inválida');
  }
  return result;
}

export function nextCycleAfterFocus(cycle, actualSeconds) {
  if (!cycle.enabled || actualSeconds <= 0) return cycle;
  const completedFocus = (cycle.completedFocus || 0) + 1;
  const routine = normalizeRoutine(cycle.routine);
  const sequenceComplete = completedFocus >= routine.focusCount;
  const breakMinutes = sequenceComplete
    ? routine.longBreakMinutes
    : routine.shortBreakMinutes;
  return {
    ...cycle,
    completedFocus: sequenceComplete && breakMinutes === 0 ? 0 : completedFocus,
    pendingBreak: breakMinutes > 0,
  };
}

export function plannedBreakMinutes(cycle) {
  const routine = normalizeRoutine(cycle.routine);
  const completed = cycle.completedFocus || 0;
  return completed > 0 && completed % routine.focusCount === 0
    ? routine.longBreakMinutes
    : routine.shortBreakMinutes;
}

export function canBeginPlannedBreak(cycle, timer) {
  return Boolean(
    cycle.enabled
    && cycle.pendingBreak
    && cycle.phase === 'focus'
    && !timer.running
    && !timer.paused
    && !(timer.elapsed > 0),
  );
}

export function normalizeNamedRoutine(input) {
  const name = typeof input?.name === 'string' ? input.name.trim() : '';
  if (!name || name.length > 60) {
    throw new Error('Nome da rotina deve ter entre 1 e 60 caracteres');
  }
  return { ...normalizeRoutine(input), name };
}

export function saveNamedRoutine(routines, input) {
  const normalized = normalizeNamedRoutine(input);
  const id = input.id || (globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`);
  const next = { ...normalized, id };
  return routines.some((item) => item.id === id)
    ? routines.map((item) => (item.id === id ? next : item))
    : [...routines, next];
}

export function removeNamedRoutine(routines, id) {
  return routines.filter((item) => item.id !== id);
}

export function duplicateNamedRoutine(
  routines,
  id,
  generateId = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`,
) {
  const source = routines.find((item) => item.id === id);
  if (!source) throw new Error('Rotina não encontrada');
  const copy = {
    ...normalizeNamedRoutine({ ...source, name: `${source.name.slice(0, 52)} (cópia)` }),
    id: generateId(),
  };
  if (routines.some((item) => item.id === copy.id)) throw new Error('Identificador duplicado');
  return { routines: [...routines, copy], copy };
}
