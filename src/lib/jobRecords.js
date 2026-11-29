export const JOB_CATEGORIES = ['Tecnologia', 'Logística', 'Operações', 'Administração', 'Outros'];
export const JOB_MODALITIES = ['Remoto', 'Híbrido', 'Presencial', 'Não informado'];
export const JOB_STATUSES = ['Disponível', 'Interesse', 'Candidatura preparada', 'Candidatura enviada', 'Entrevista', 'Encerrada'];
export const JOB_SOURCES = ['manual', 'community'];

const clean = (value) => String(value ?? '').trim();

const professionalProfileFields = [
  'name', 'headline', 'location', 'email', 'phone', 'links',
  'summary', 'experience', 'skills', 'education',
];

export const PROFILE_LIMITS = {
  name: 120,
  headline: 160,
  location: 160,
  email: 200,
  phone: 80,
  links: 1000,
  summary: 2500,
  experience: 5000,
  skills: 2000,
  education: 2000,
};

export const CAREER_MOMENTS = [
  { id: 'primeiro-emprego', label: 'Busco meu primeiro emprego' },
  { id: 'mudar-area', label: 'Quero mudar de área' },
  { id: 'crescer', label: 'Quero crescer profissionalmente' },
  { id: 'freelance', label: 'Quero trabalhar por conta própria' },
  { id: 'nao-sei', label: 'Estou explorando possibilidades' },
];

export const CAREER_AREAS = [
  'Tecnologia', 'Saúde', 'Educação', 'Comunicação', 'Negócios',
  'Direito', 'Arte & Design', 'Engenharia', 'Ciências', 'Outro',
];

export const CAREER_ROLES = {
  Tecnologia: ['Desenvolvedor', 'Designer UX', 'Analista de Dados', 'QA', 'Product Manager'],
  Saúde: ['Enfermeiro', 'Técnico em Saúde', 'Psicólogo', 'Nutricionista', 'Fisioterapeuta'],
  Educação: ['Professor', 'Pedagogo', 'Instrutor', 'Tutor', 'Coordenador'],
  Comunicação: ['Jornalista', 'Redator', 'Social Media', 'Relações Públicas', 'Publicitário'],
  Negócios: ['Analista', 'Consultor', 'Gestor de Projetos', 'Empreendedor', 'Vendedor'],
  Direito: ['Advogado', 'Assistente Jurídico', 'Paralegal', 'Analista Jurídico', 'Consultor'],
  'Arte & Design': ['Designer Gráfico', 'Ilustrador', 'Motion Designer', 'Diretor de Arte', 'Fotógrafo'],
  Engenharia: ['Engenheiro Civil', 'Engenheiro de Software', 'Engenheiro Mecânico', 'Técnico', 'Projetista'],
  Ciências: ['Pesquisador', 'Analista', 'Biólogo', 'Químico', 'Estatístico'],
  Outro: ['Profissional Autônomo', 'Assistente', 'Analista', 'Coordenador', 'Consultor'],
};

export const SKILL_SUGGESTIONS = [
  'Excel', 'Word', 'Inglês', 'Comunicação', 'Gestão de tempo',
  'Python', 'JavaScript', 'React', 'Figma', 'Atendimento', 'Vendas',
];
export const MAX_FEATURED_SKILLS = 3;
export const INDEPENDENT_SERVICES = [
  'Serviços especializados', 'Projetos criativos', 'Produtos digitais',
  'Comércio e vendas', 'Aulas e consultorias', 'Ainda estou definindo',
];
export const INDEPENDENT_CLIENTS = [
  'Pessoas físicas', 'Pequenas empresas', 'Empresas maiores',
  'Comunidades e organizações', 'Ainda não sei',
];
export const INDEPENDENT_CHANNELS = [
  'Indicação e networking', 'Plataformas de freelancers',
  'Redes sociais e portfólio', 'Contato direto com clientes', 'Ainda vou experimentar',
];
export const INDEPENDENT_OFFERS = [
  'Diagnóstico ou conversa inicial', 'Serviço com entrega definida',
  'Projeto sob orçamento', 'Produto pronto para compra', 'Ainda preciso testar a oferta',
];
export const INDEPENDENT_DELIVERABLES = [
  'Uma entrega pequena em até uma semana', 'Uma demonstração ou amostra',
  'Uma sessão de atendimento', 'Um projeto piloto', 'Ainda vou definir o formato',
];
export const INDEPENDENT_FIRST_ACTIONS = [
  'Descrever minha oferta em uma frase', 'Criar um exemplo do meu trabalho',
  'Conversar com um possível cliente', 'Publicar meu portfólio ou anúncio', 'Definir como vou cobrar',
];
export const EXPLORATION_INTERESTS = [
  'Criar e desenvolver', 'Resolver problemas', 'Cuidar e ajudar pessoas',
  'Comunicar e ensinar', 'Organizar e analisar', 'Empreender',
];
export const EXPLORATION_PREFERENCES = [
  'Aprender na prática', 'Experimentar projetos curtos',
  'Conversar com profissionais', 'Fazer cursos introdutórios', 'Observar oportunidades',
];
export const EXPLORATION_ACTIONS = [
  'Testar uma atividade', 'Conhecer uma profissão', 'Montar um projeto simples',
  'Pesquisar formações', 'Conversar com alguém da área',
];

export function normalizeSkillTags(input) {
  const source = Array.isArray(input)
    ? input
    : typeof input === 'string' ? input.split(/[,;\n]/) : [];
  const tags = [];
  for (const raw of source) {
    const value = clean(raw).slice(0, 40);
    if (value && !tags.some((tag) => tag.toLocaleLowerCase('pt-BR') === value.toLocaleLowerCase('pt-BR'))) {
      tags.push(value);
    }
    if (tags.length === MAX_FEATURED_SKILLS) break;
  }
  return tags;
}

export function normalizeCareerDetails(value) {
  const source = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  return Object.fromEntries(
    ['service', 'client', 'channel', 'offer', 'deliverable', 'firstAction', 'interest', 'preference', 'nextAction']
      .map((key) => [key, clean(source[key]).slice(0, 120)]),
  );
}

export function normalizeProfessionalProfile(value) {
  const source = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  const result = Object.fromEntries(
    professionalProfileFields.map((key) => [key, typeof source[key] === 'string' ? source[key] : '']),
  );
  const onboarding = source.onboarding && typeof source.onboarding === 'object'
    ? source.onboarding
    : {};
  result.onboarding = {
    moment: clean(onboarding.moment),
    area: clean(onboarding.area),
    role: clean(onboarding.role),
    completed: onboarding.completed === true,
    details: normalizeCareerDetails(onboarding.details),
  };
  result.featuredSkills = normalizeSkillTags(source.featuredSkills ?? source.skills);
  result.compatibilityConsent = source.compatibilityConsent === true;
  return result;
}

export function validateProfessionalProfile(value) {
  const normalized = normalizeProfessionalProfile(value);
  for (const key of professionalProfileFields) {
    if (normalized[key].length > PROFILE_LIMITS[key]) {
      throw new Error(`Limite excedido: ${key}`);
    }
  }
  if (normalized.onboarding.role.length > 160 || normalized.onboarding.area.length > 80) {
    throw new Error('Área ou cargo excedeu o limite.');
  }
  if (Object.values(normalized.onboarding.details).some((value) => value.length > 120)) {
    throw new Error('Resposta excedeu o limite.');
  }
  return normalized;
}

export function generateCareerObjective(moment, role, area) {
  if (!role || !area) return '';
  const phrase = {
    'primeiro-emprego': `Em início de carreira em ${area}, busco uma oportunidade como ${role} para desenvolver minhas competências e aprender na prática.`,
    'mudar-area': `Em transição para ${area}, busco atuar como ${role}, aplicando experiências anteriores e desenvolvendo novas competências.`,
    crescer: `Busco crescer profissionalmente em ${area}, atuando como ${role} e ampliando minhas responsabilidades.`,
    freelance: `Busco oportunidades de atuação independente em ${area}, oferecendo serviços como ${role}.`,
    'nao-sei': `Exploro oportunidades em ${area}, com interesse em desenvolver competências para atuar como ${role}.`,
  };
  return phrase[moment] || phrase['nao-sei'];
}

export function branchSteps(moment) {
  if (moment === 'freelance') {
    return [
      { key: 'service', title: 'O que você gostaria de oferecer?', options: INDEPENDENT_SERVICES },
      { key: 'client', title: 'Para quem gostaria de trabalhar?', options: INDEPENDENT_CLIENTS },
      { key: 'channel', title: 'Como pretende encontrar clientes?', options: INDEPENDENT_CHANNELS },
      { key: 'offer', title: 'Como pretende apresentar sua primeira oferta?', options: INDEPENDENT_OFFERS },
      { key: 'deliverable', title: 'Qual entrega inicial parece viável?', options: INDEPENDENT_DELIVERABLES },
      { key: 'firstAction', title: 'Qual será seu primeiro passo?', options: INDEPENDENT_FIRST_ACTIONS },
    ];
  }
  if (moment === 'nao-sei') {
    return [
      { key: 'interest', title: 'O que desperta sua curiosidade?', options: EXPLORATION_INTERESTS },
      { key: 'preference', title: 'Como prefere descobrir novas possibilidades?', options: EXPLORATION_PREFERENCES },
      { key: 'nextAction', title: 'Qual pequeno passo quer experimentar?', options: EXPLORATION_ACTIONS },
    ];
  }
  return [];
}

export function generateCareerSummary(profile) {
  const normalized = normalizeProfessionalProfile(profile);
  const { moment, area, role, details } = normalized.onboarding;
  if (moment === 'freelance') {
    return `Busco desenvolver uma atuação independente em ${area || 'uma área de interesse'}${role ? `, com foco em ${role}` : ''}. Pretendo oferecer ${details.service || 'serviços a definir'} para ${details.client || 'um público a definir'}, explorando ${details.channel || 'canais de aquisição de clientes'}. Oferta inicial: ${details.offer || 'a definir'}. Entrega: ${details.deliverable || 'a definir'}. Primeiro passo: ${details.firstAction || 'a definir'}.`;
  }
  if (moment === 'nao-sei') {
    return `Estou explorando possibilidades profissionais${area ? ` em ${area}` : ''}${role ? `, com interesse em ${role}` : ''}. Tenho curiosidade por ${details.interest || 'diferentes atividades'} e quero ${details.preference ? details.preference.toLocaleLowerCase('pt-BR') : 'aprender sobre diferentes caminhos'}. Próximo passo: ${details.nextAction || 'definir um experimento simples'}.`;
  }
  return generateCareerObjective(moment, role, area);
}

export function profileCompletion(value) {
  const profile = normalizeProfessionalProfile(value);
  return [
    profile.onboarding.moment,
    profile.onboarding.area,
    profile.onboarding.role,
    profile.summary,
    profile.experience,
    profile.education,
    profile.featuredSkills.length > 0,
  ].filter(Boolean).length;
}

export function profileResumeText(value) {
  const profile = validateProfessionalProfile(value);
  return [
    profile.name,
    profile.headline || profile.onboarding.role,
    profile.location,
    [profile.email, profile.phone].filter(Boolean).join(' · '),
    profile.links,
    profile.summary && `RESUMO\n${profile.summary}`,
    profile.experience && `EXPERIÊNCIA\n${profile.experience}`,
    (profile.featuredSkills.length || profile.skills)
      && `COMPETÊNCIAS\n${profile.featuredSkills.length ? profile.featuredSkills.join(' · ') : profile.skills}`,
    profile.education && `FORMAÇÃO\n${profile.education}`,
  ].filter(Boolean).join('\n\n');
}

export function independentActionPlan(profile) {
  const normalized = normalizeProfessionalProfile(profile);
  if (normalized.onboarding.moment !== 'freelance') return null;
  const details = normalized.onboarding.details;
  return {
    service: details.service || 'Definir o serviço',
    client: details.client || 'Definir o público',
    channel: details.channel || 'Escolher um canal',
    offer: details.offer || 'Definir uma oferta',
    deliverable: details.deliverable || 'Definir uma entrega',
    firstAction: details.firstAction || 'Escolher uma primeira ação',
    skills: normalized.featuredSkills,
  };
}

export const EMPLOYMENT_MOMENTS = ['primeiro-emprego', 'mudar-area', 'crescer'];

export function careerJourney(value) {
  const profile = normalizeProfessionalProfile(value);
  if (profile.onboarding.moment === 'freelance') return 'independent';
  if (profile.onboarding.moment === 'nao-sei') return 'exploration';
  if (EMPLOYMENT_MOMENTS.includes(profile.onboarding.moment)) return 'employment';
  return 'onboarding';
}

export function resumeRequirements(value) {
  const profile = normalizeProfessionalProfile(value);
  return [
    { key: 'name', label: 'nome', complete: Boolean(profile.name.trim()) },
    { key: 'contact', label: 'e-mail ou telefone', complete: Boolean(profile.email.trim() || profile.phone.trim()) },
    { key: 'area', label: 'área de atuação', complete: Boolean(profile.onboarding.area.trim()) },
    { key: 'role', label: 'cargo desejado', complete: Boolean(profile.onboarding.role.trim()) },
    { key: 'summary', label: 'resumo profissional', complete: Boolean(profile.summary.trim()) },
    { key: 'experience', label: 'experiência ou projetos', complete: Boolean(profile.experience.trim()) },
    { key: 'education', label: 'formação', complete: Boolean(profile.education.trim()) },
    { key: 'skills', label: 'até três habilidades principais', complete: profile.featuredSkills.length > 0 },
  ];
}

export function canAccessJobPortal(value) {
  const profile = normalizeProfessionalProfile(value);
  return profile.onboarding.completed
    && careerJourney(profile) === 'employment'
    && resumeRequirements(profile).every((item) => item.complete);
}

export const PREPARATION_LIMITS = {
  resume: 10000,
  coverLetter: 10000,
  resumeFile: 5 * 1024 * 1024,
  requirements: 3,
};

const preparationFileTypes = {
  '.pdf': 'application/pdf',
  '.txt': 'text/plain',
  '.json': 'application/json',
};

function normalizePreparationFile(file) {
  if (!file || typeof file !== 'object' || typeof file.name !== 'string'
    || typeof file.data !== 'string' || !Number.isFinite(file.size)
    || file.size > PREPARATION_LIMITS.resumeFile) return null;
  const extension = `.${file.name.split('.').pop()?.toLowerCase()}`;
  if (!Object.hasOwn(preparationFileTypes, extension)) return null;
  return {
    name: file.name,
    type: file.type || preparationFileTypes[extension],
    size: file.size,
    data: file.data,
  };
}

export function normalizePreparation(job) {
  const raw = job?.applicationPreparation;
  return {
    resume: typeof raw?.resume === 'string' ? raw.resume : '',
    coverLetter: typeof raw?.coverLetter === 'string' ? raw.coverLetter : '',
    resumeFile: normalizePreparationFile(raw?.resumeFile),
    requirements: Array.isArray(raw?.requirements)
      ? raw.requirements
        .filter((item) => item && typeof item.text === 'string')
        .map((item) => ({
          id: String(item.id),
          text: item.text,
          done: Boolean(item.done),
        }))
        .slice(0, PREPARATION_LIMITS.requirements)
      : [],
    reviewed: Boolean(raw?.reviewed),
    reviewedAt: Number.isFinite(raw?.reviewedAt) ? raw.reviewedAt : null,
  };
}

export function savePreparation(job, fields, at = Date.now()) {
  if (!isTrackableJob(job)) throw new Error('Somente vagas da comunidade permitem preparar candidaturas.');
  if (!Number.isFinite(at)) throw new Error('Data inválida.');

  const previous = normalizePreparation(job);
  const resume = clean(fields.resume);
  const coverLetter = clean(fields.coverLetter);
  const resumeFile = normalizePreparationFile(fields.resumeFile);
  if (fields.resumeFile && !resumeFile) throw new Error('Anexe um arquivo PDF, TXT ou JSON de até 5 MB.');
  if (resume.length > PREPARATION_LIMITS.resume || coverLetter.length > PREPARATION_LIMITS.coverLetter) {
    throw new Error('Texto excede o limite permitido.');
  }

  const requirements = (Array.isArray(fields.requirements) ? fields.requirements : [])
    .map((item, index) => ({
      id: String(item.id ?? index),
      text: clean(item.text),
      done: Boolean(item.done),
    }))
    .filter((item) => item.text);
  if (requirements.length > PREPARATION_LIMITS.requirements || requirements.some((item) => item.text.length > 200)) {
    throw new Error('Limite de requisitos excedido.');
  }

  const changed = previous.resume !== resume
    || previous.coverLetter !== coverLetter
    || JSON.stringify(previous.resumeFile) !== JSON.stringify(resumeFile)
    || JSON.stringify(previous.requirements) !== JSON.stringify(requirements);

  return {
    ...job,
    applicationPreparation: {
      resume,
      resumeFile,
      coverLetter,
      requirements,
      reviewed: changed ? false : previous.reviewed,
      reviewedAt: changed ? null : previous.reviewedAt,
    },
    updatedAt: at,
  };
}

export function setPreparationReviewed(job, reviewed, at = Date.now()) {
  if (!isTrackableJob(job)) throw new Error('Somente vagas da comunidade permitem preparar candidaturas.');
  if (!Number.isFinite(at)) throw new Error('Data inválida.');

  const previous = normalizePreparation(job);
  if (reviewed && ((!previous.resume && !previous.resumeFile) || !previous.coverLetter)) {
    throw new Error('Anexe ou preencha o currículo e escreva a carta antes de marcar como revisada.');
  }

  return {
    ...job,
    applicationPreparation: {
      ...previous,
      reviewed: Boolean(reviewed),
      reviewedAt: reviewed ? at : null,
    },
    updatedAt: at,
  };
}

export function clearPreparation(job, at = Date.now()) {
  if (!isTrackableJob(job)) throw new Error('Somente vagas da comunidade permitem preparar candidaturas.');
  if (!Number.isFinite(at)) throw new Error('Data inválida.');

  const jobWithoutPreparation = { ...job };
  delete jobWithoutPreparation.applicationPreparation;
  return {
    ...jobWithoutPreparation,
    updatedAt: at,
  };
}

export function validateJob(input) {
  const title = clean(input.title);
  const company = clean(input.company);
  if (!title || !company) throw new Error('Informe o cargo e a empresa.');
  const url = clean(input.url);
  if (url) {
    let parsed;
    try {
      parsed = new URL(url);
    } catch {
      throw new Error('O link deve ser uma URL válida.');
    }
    if (!['https:', 'http:'].includes(parsed.protocol)) {
      throw new Error('Use um link HTTP ou HTTPS.');
    }
  }
  return {
    title,
    company,
    source: JOB_SOURCES.includes(input.source) ? input.source : 'manual',
    location: clean(input.location),
    category: clean(input.category).slice(0, 80) || 'Outros',
    modality: JOB_MODALITIES.includes(input.modality) ? input.modality : 'Não informado',
    salary: clean(input.salary),
    type: clean(input.type),
    url,
    description: clean(input.description),
    notes: clean(input.notes),
    status: JOB_STATUSES.includes(input.status) ? input.status : 'Interesse',
  };
}

export function createJob(
  input,
  now = Date.now(),
  id,
) {
  const validated = validateJob(input);
  return {
    ...validated,
    id: id === undefined ? createJobId(now) : id,
    source: input.source === 'community' ? 'community' : 'manual',
    status: input.source === 'community' ? 'Disponível' : validated.status,
    createdAt: now,
    updatedAt: now,
  };
}

function createJobId(now) {
  const cryptoApi = typeof globalThis === 'undefined' ? null : globalThis.crypto;
  return cryptoApi && typeof cryptoApi.randomUUID === 'function'
    ? cryptoApi.randomUUID()
    : `${now}-${Math.random()}`;
}

export function editJob(job, input, now = Date.now()) {
  const normalizedJob = normalizeJobSource(job);
  if (!isManualJob(normalizedJob)) throw new Error('Somente vagas criadas por você podem ser editadas.');
  const validated = validateJob(input);
  // The source remains immutable regardless of incoming form values.
  const { source: ignoredSource, ...fields } = validated;
  return { ...normalizedJob, ...fields, source: 'manual', updatedAt: now };
}

export function publishJobToCommunity(job, at = Date.now()) {
  const normalizedJob = normalizeJobSource(job);
  if (!isManualJob(normalizedJob)) {
    throw new Error('Somente vagas criadas por você podem ser compartilhadas.');
  }
  if (!Number.isFinite(at)) throw new Error('Data inválida.');

  return {
    ...normalizedJob,
    communityVisible: true,
    publishedAt: at,
    updatedAt: at,
  };
}

export function setCommunityVisibility(job, visible, at = Date.now()) {
  const normalizedJob = normalizeJobSource(job);
  if (!isManualJob(normalizedJob)) {
    throw new Error('Somente vagas criadas por você podem alterar o compartilhamento.');
  }
  if (!Number.isFinite(at)) throw new Error('Data inválida.');
  if (visible && normalizedJob.status === 'Encerrada') {
    throw new Error('Vagas encerradas não podem ser compartilhadas na comunidade.');
  }

  return {
    ...normalizedJob,
    communityVisible: Boolean(visible),
    publishedAt: visible ? (normalizedJob.publishedAt || at) : normalizedJob.publishedAt || null,
    updatedAt: at,
  };
}

export function isManualJob(job) {
  return job?.source === 'manual';
}

export function normalizeJobSource(job) {
  if (!job || job.source === 'manual' || job.source === 'community') return job;
  return { ...job, source: 'manual' };
}

export function isCommunityJob(job) {
  return job?.source === 'community';
}

export function isCommunityVisible(job) {
  return isCommunityJob(job) || (isManualJob(job) && job.communityVisible === true);
}

export function isTrackableJob(job) {
  return isCommunityJob(job) && job?.status !== 'Encerrada';
}

export function isApplicationRecord(job) {
  return isTrackableJob(job);
}

export function archiveJob(job, at = Date.now()) {
  if (!isCommunityJob(job) || job?.status !== 'Encerrada') {
    throw new Error('Somente vagas compartilhadas encerradas podem ser arquivadas.');
  }
  if (!Array.isArray(job.applicationEvents) || job.applicationEvents.length === 0) {
    throw new Error('A vaga precisa ter histórico de acompanhamento antes de ser arquivada.');
  }
  if (!Number.isFinite(at)) throw new Error('Data inválida.');

  return {
    ...job,
    archived: true,
    archivedAt: at,
    updatedAt: at,
  };
}

export function jobLabel(job) {
  if (isManualJob(normalizeJobSource(job))) return 'Criada por mim';
  if (isCommunityJob(job)) return 'Compartilhada';
  return 'Exemplo';
}

export function filterJobs(
  jobs,
  {
    query = '', location = '', search = '', category = 'Todas', source = 'Todas', status = 'Todas',
  } = {},
) {
  const q = clean(query).toLocaleLowerCase('pt-BR');
  const l = clean(location).toLocaleLowerCase('pt-BR');
  const s = clean(search).toLocaleLowerCase('pt-BR');
  const normalizedCategory = clean(category).toLocaleLowerCase('pt-BR');
  const normalizedSource = clean(source).toLocaleLowerCase('pt-BR');
  const normalizedStatus = clean(status).toLocaleLowerCase('pt-BR');
  return (Array.isArray(jobs) ? jobs : []).filter((job) => {
    if (normalizedStatus === 'arquivadas' && job?.archived !== true) return false;
    if (normalizedStatus !== 'arquivadas' && job?.archived === true) return false;
    const text = [job.title, job.company, job.description, job.location, job.modality]
      .join(' ')
      .toLocaleLowerCase('pt-BR');
    const place = [job.location, job.modality].join(' ').toLocaleLowerCase('pt-BR');
    return (s ? text.includes(s) : text.includes(q))
      && place.includes(l)
      && (!normalizedSource || normalizedSource === 'todas'
        || (normalizedSource === 'manual' ? isManualJob(normalizeJobSource(job)) : (
          isCommunityVisible(job)
          && (normalizedStatus === 'arquivadas'
            || String(job.status || '').toLocaleLowerCase('pt-BR') !== 'encerrada')
        )))
      && (!normalizedCategory || normalizedCategory === 'todas'
        || String(job.category || '').toLocaleLowerCase('pt-BR') === normalizedCategory)
      && (normalizedStatus === 'todas'
        || normalizedStatus === 'arquivadas'
        || (isApplicationRecord(job)
          && String(job.status || 'Interesse').toLocaleLowerCase('pt-BR') === normalizedStatus));
  });
}
