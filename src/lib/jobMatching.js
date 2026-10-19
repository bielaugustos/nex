import { canAccessJobPortal, normalizeProfessionalProfile } from './jobRecords.js';

const normalize = (value) => String(value ?? '')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLocaleLowerCase('pt-BR')
  .replace(/[^a-z0-9+#.]+/g, ' ')
  .trim();

export function tokenizeSkills(value) {
  const source = Array.isArray(value) ? value : String(value ?? '').split(/[,;\n]/);
  return [...new Set(source.map(normalize).filter(Boolean))];
}

export function extractJobRequirements(job) {
  const items = job?.applicationPreparation?.requirements;
  return [...new Set(
    (Array.isArray(items) ? items : [])
      .map((item) => String(item?.text ?? '').trim())
      .filter(Boolean),
  )].slice(0, 30);
}

export function compareProfileToJob(profile, job) {
  if (!canAccessJobPortal(profile)) {
    return {
      available: false,
      matched: [],
      missing: [],
      total: 0,
      percent: null,
      reason: 'Complete o currículo na jornada de emprego.',
    };
  }

  const normalizedProfile = normalizeProfessionalProfile(profile);
  const profileFields = [
    normalizedProfile.headline,
    normalizedProfile.summary,
    normalizedProfile.experience,
    normalizedProfile.education,
    normalizedProfile.onboarding.area,
    normalizedProfile.onboarding.role,
    ...normalizedProfile.featuredSkills,
    normalizedProfile.skills,
  ].map(normalize).filter(Boolean);
  const skills = tokenizeSkills([
    ...normalizedProfile.featuredSkills,
    ...tokenizeSkills(normalizedProfile.skills),
  ]);
  const requirements = extractJobRequirements(job);

  if (!requirements.length) {
    return {
      available: true,
      matched: [],
      missing: [],
      total: 0,
      percent: null,
      reason: 'Cadastre requisitos específicos na preparação da vaga para comparar.',
    };
  }

  const matched = [];
  const missing = [];
  requirements.forEach((requirement) => {
    const normalizedRequirement = normalize(requirement);
    const hits = skills.filter((skill) => (
      skill === normalizedRequirement
      || ` ${normalizedRequirement} `.includes(` ${skill} `)
    ));
    const foundInProfile = profileFields.some((field) => (
      ` ${field} `.includes(` ${normalizedRequirement} `)
    ));
    (hits.length || foundInProfile ? matched : missing).push({
      requirement,
      skills: hits,
    });
  });

  return {
    available: true,
    matched,
    missing,
    total: requirements.length,
    percent: Math.round((100 * matched.length) / requirements.length),
    reason: null,
  };
}
