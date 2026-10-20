import {
  canAccessJobPortal, isCommunityJob, normalizeProfessionalProfile,
} from './jobRecords.js';
import { preferenceSignals } from './jobPreferences.js';
import { interestSignalsForJob } from './jobInterestSignals.js';

const normalize = (value) => String(value ?? '')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLocaleLowerCase('pt-BR')
  .replace(/[^a-z0-9+#.]+/g, ' ')
  .trim();

const keywordStopWords = new Set([
  'a', 'ao', 'aos', 'as', 'com', 'da', 'das', 'de', 'do', 'dos', 'e', 'em', 'na',
  'nas', 'no', 'nos', 'o', 'os', 'para', 'por', 'que', 'um', 'uma', 'uns', 'umas',
  'como', 'mais', 'sobre', 'entre', 'seu', 'sua', 'seus', 'suas', 'busco',
  'atuar', 'atuacao', 'experiencia', 'profissional', 'desenvolver', 'desenvolvimento',
]);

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

function tokenizeKeywords(value) {
  return [...new Set(
    normalize(value)
      .split(/\s+/)
      .filter((token) => token.length >= 3 && !keywordStopWords.has(token)),
  )];
}

function profileKeywords(profile) {
  const normalizedProfile = normalizeProfessionalProfile(profile);
  return [...new Set([
    ...normalizedProfile.featuredSkills.flatMap((skill) => tokenizeKeywords(skill)),
    ...[
      normalizedProfile.headline,
      normalizedProfile.onboarding.area,
      normalizedProfile.onboarding.role,
      normalizedProfile.summary,
      normalizedProfile.experience,
      normalizedProfile.education,
    ].flatMap(tokenizeKeywords),
  ])].slice(0, 30);
}

export function compareProfileToJob(profile, job) {
  const normalizedProfile = normalizeProfessionalProfile(profile);
  if (!normalizedProfile.compatibilityConsent) {
    return {
      available: false,
      matched: [],
      missing: [],
      total: 0,
      percent: null,
      reason: 'Permita o uso do seu currículo para calcular a compatibilidade.',
    };
  }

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

  // Only declared skills and complete, verifiable statements count as evidence.
  // Finding "React" in "React and Python" does not satisfy the compound requirement.
  const skills = tokenizeSkills([
    ...normalizedProfile.featuredSkills,
    ...tokenizeSkills(normalizedProfile.skills),
  ]);
  const profileStatements = [
    normalizedProfile.headline,
    normalizedProfile.summary,
    normalizedProfile.experience,
    normalizedProfile.education,
  ].map(normalize).filter(Boolean);
  const requirements = extractJobRequirements(job);

  if (!requirements.length) {
    const jobText = normalize([
      job?.title,
      job?.category,
      job?.description,
    ].join(' '));
    const jobWords = new Set(jobText.split(/\s+/).filter(Boolean));
    const keywords = profileKeywords(normalizedProfile);
    const matched = keywords.filter((keyword) => jobWords.has(keyword)).slice(0, 3);

    if (keywords.length > 0 && matched.length > 0) {
      return {
        available: true,
        matched: matched.map((requirement) => ({ requirement, skills: [requirement] })),
        missing: [],
        total: Math.min(3, keywords.length),
        percent: Math.round((100 * matched.length) / Math.min(3, keywords.length)),
        mode: 'keywords',
        reason: null,
      };
    }

    return {
      available: true, matched: [], missing: [], total: 0, percent: null,
      reason: 'Não há palavras-chave suficientes na vaga para comparar com o currículo.',
    };
  }

  const matched = [];
  const missing = [];
  requirements.forEach((requirement) => {
    const phrase = normalize(requirement);
    const exactSkill = skills.includes(phrase);
    const completeStatement = profileStatements.some((field) =>
      (` ${field} `).includes(` ${phrase} `));
    (exactSkill || completeStatement ? matched : missing).push({
      requirement,
      skills: exactSkill ? [requirement] : [],
    });
  });

  return {
    available: true,
    matched,
    missing,
    total: requirements.length,
    percent: Math.round((100 * matched.length) / requirements.length),
    mode: 'requirements',
    reason: null,
  };
}

function relevanceScore(profile, job) {
  if (!isCommunityJob(job)) return 0;

  const normalizedProfile = normalizeProfessionalProfile(profile);
  if (!normalizedProfile.compatibilityConsent) return 0;
  const searchableJob = normalize([
    job.title,
    job.company,
    job.description,
    job.category,
  ].join(' '));
  const selectedTerms = [
    ...normalizedProfile.featuredSkills,
    normalizedProfile.onboarding.area,
    normalizedProfile.onboarding.role,
  ].map(normalize).filter(Boolean);
  const termScore = selectedTerms.reduce(
    (score, term) => score + (` ${searchableJob} `.includes(` ${term} `) ? 1 : 0),
    0,
  );
  const comparison = compareProfileToJob(normalizedProfile, job);

  return termScore * 100 + (comparison.percent || 0);
}

export function rankJobsForProfile(jobs, profile) {
  return (Array.isArray(jobs) ? jobs : [])
    .map((job, index) => ({ job, index, score: relevanceScore(profile, job) }))
    .sort((left, right) => right.score - left.score || left.index - right.index)
    .map(({ job }) => job);
}

/** Transparent discovery signals, never a claim of professional qualification. */
export function explainJobRelevance(profile, job, preferences = {}, context = {}) {
  if (!isCommunityJob(job)) return { eligible: false, score: 0, reasons: [] };
  const normalizedProfile = normalizeProfessionalProfile(profile);
  if (!normalizedProfile.compatibilityConsent || !canAccessJobPortal(normalizedProfile)) {
    return { eligible: false, score: 0, reasons: [] };
  }

  const title = normalize(job?.title);
  const category = normalize(job?.category);
  const description = normalize(job?.description);
  const area = normalize(normalizedProfile.onboarding.area);
  const role = normalize(normalizedProfile.onboarding.role);
  const skills = tokenizeSkills(normalizedProfile.featuredSkills).slice(0, 3);
  const reasons = [];
  const includesPhrase = (text, term) => Boolean(term) && (` ${text} `).includes(` ${term} `);

  if (role && includesPhrase(title, role)) {
    reasons.push({ type: 'role', label: 'Cargo desejado no título', points: 4 });
  }
  if (area && (includesPhrase(category, area) || includesPhrase(description, area))) {
    reasons.push({ type: 'area', label: 'Área profissional relacionada', points: 2 });
  }
  const foundSkills = skills.filter((skill) => includesPhrase(`${title} ${description}`, skill));
  if (foundSkills.length) {
    reasons.push({
      type: 'skills',
      label: `Habilidades citadas: ${foundSkills.join(', ')}`,
      points: foundSkills.length,
    });
  }
  reasons.push(...preferenceSignals(job, preferences));
  reasons.push(...interestSignalsForJob(
    job,
    context.jobs,
    context.interests,
    preferences.useSavedInterests === true,
  ));

  return {
    eligible: true,
    score: reasons.reduce((sum, item) => sum + item.points, 0),
    reasons,
  };
}

export function discoverJobs(jobs, profile, preferences = {}, interests = {}) {
  return (Array.isArray(jobs) ? jobs : [])
    .map((job, index) => ({
      job,
      index,
      relevance: explainJobRelevance(profile, job, preferences, { jobs, interests }),
    }))
    .filter((entry) => entry.relevance.eligible && entry.relevance.score > 0)
    .sort((left, right) => right.relevance.score - left.relevance.score || left.index - right.index);
}
