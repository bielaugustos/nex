/** Optional, local-only preferences. Missing job data never counts as a match. */
export const MODALITY_PREFERENCES = ['Indiferente', 'Remoto', 'Híbrido', 'Presencial'];
export const CONTRACT_PREFERENCES = ['Indiferente', 'CLT', 'PJ', 'Estágio'];
export const LEVEL_PREFERENCES = ['Indiferente', 'Estágio', 'Júnior', 'Pleno', 'Sênior'];

const limit = (value, max = 120) => String(value ?? '').trim().slice(0, max);

export const normalizePreferenceText = (value) => limit(value)
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLocaleLowerCase('pt-BR');

export function normalizeJobPreferences(input = {}) {
  const data = input && typeof input === 'object' && !Array.isArray(input) ? input : {};
  const choose = (value, options) => options.includes(value) ? value : 'Indiferente';
  const rawSalary = String(data.minimumSalary ?? '').trim();
  const salary = rawSalary && /^\d{1,8}$/.test(rawSalary) && Number(rawSalary) > 0
    ? String(Number(rawSalary))
    : '';

  return {
    modality: choose(data.modality, MODALITY_PREFERENCES),
    contract: choose(data.contract, CONTRACT_PREFERENCES),
    level: choose(data.level, LEVEL_PREFERENCES),
    location: limit(data.location, 100),
    minimumSalary: salary,
    useSavedInterests: data.useSavedInterests === true,
  };
}

/** Parse only unambiguous BRL amounts (e.g. R$ 3.000 or R$ 3000). */
export function parseJobSalary(value) {
  const source = String(value ?? '').trim();
  const match = source.match(/R\$\s*(\d{1,3}(?:\.\d{3})+|\d{4,8})(?:,\d{2})?/i);
  return match ? Number(match[1].replace(/\./g, '')) : null;
}

export function preferenceSignals(job, input) {
  const preferences = normalizeJobPreferences(input);
  const reasons = [];
  const normalize = normalizePreferenceText;
  const modality = normalize(job?.modality);

  if (
    preferences.modality !== 'Indiferente'
    && modality
    && modality !== 'nao informado'
    && modality === normalize(preferences.modality)
  ) {
    reasons.push({
      type: 'modality',
      label: `Modalidade desejada: ${preferences.modality}`,
      points: 2,
    });
  }
  // Contract and level are only used when the source provides structured fields.
  if (
    preferences.contract !== 'Indiferente'
    && job?.contract
    && normalize(job.contract) === normalize(preferences.contract)
  ) {
    reasons.push({ type: 'contract', label: `Contrato: ${preferences.contract}`, points: 1 });
  }
  if (
    preferences.level !== 'Indiferente'
    && job?.level
    && normalize(job.level) === normalize(preferences.level)
  ) {
    reasons.push({ type: 'level', label: `Nível: ${preferences.level}`, points: 1 });
  }
  if (
    preferences.location
    && job?.location
    && (` ${normalize(job.location)} `).includes(` ${normalize(preferences.location)} `)
  ) {
    reasons.push({ type: 'location', label: `Localização: ${preferences.location}`, points: 1 });
  }
  const salary = parseJobSalary(job?.salary);
  if (
    preferences.minimumSalary
    && salary !== null
    && salary >= Number(preferences.minimumSalary)
  ) {
    reasons.push({
      type: 'salary',
      label: 'Remuneração informada atende ao mínimo',
      points: 1,
    });
  }
  return reasons;
}
