import React from 'react';
import {
  CheckCircle, Circle, Compass, FloppyDisk, Paperclip, UserCircle,
} from '@phosphor-icons/react';
import JobSearch from '../components/JobSearch';
import JobEditor from '../components/JobEditor.jsx';
import Modal from '../components/Modal';
import { useNexo } from '../store/NexoContext';
import { useStored } from '../hooks/useStored';
import {
  createJob, editJob, filterJobs, isManualJob, isApplicationRecord, isCommunityJob, jobLabel, JOB_CATEGORIES, JOB_STATUSES,
  normalizePreparation, savePreparation, setPreparationReviewed,
  normalizeProfessionalProfile, profileResumeText, PROFILE_LIMITS, validateProfessionalProfile,
  generateCareerObjective, normalizeSkillTags, profileCompletion,
  generateCareerSummary, branchSteps,
  independentActionPlan, careerJourney, canAccessJobPortal, resumeRequirements,
  CAREER_MOMENTS, CAREER_AREAS, CAREER_ROLES, SKILL_SUGGESTIONS, MAX_FEATURED_SKILLS,
} from '../lib/jobRecords.js';
import ApplicationTracker from '../components/ApplicationTracker.jsx';
import JobCompatibility from '../components/JobCompatibility.jsx';
import { pipelineCounts } from '../lib/applicationTracking.js';
import '../styles/jobPortal.css';

function ProfessionalProfile({ profile, onSave }) {
  const normalized = normalizeProfessionalProfile(profile);
  const [open, setOpen] = React.useState(false);
  const [step, setStep] = React.useState(0);
  const [draft, setDraft] = React.useState(() => normalized);
  const [tagInput, setTagInput] = React.useState('');
  const [error, setError] = React.useState('');
  React.useEffect(() => {
    setDraft(normalizeProfessionalProfile(profile));
  }, [profile]);

  const ready = normalized.onboarding.completed;
  const actionPlan = independentActionPlan(normalized);
  const selected = draft.onboarding;
  const branches = branchSteps(selected.moment);
  const steps = [
    { key: 'moment', title: 'Seu momento' },
    ...branches.map((item) => ({ ...item, kind: 'branch' })),
    { key: 'area', title: 'Sua área' },
    { key: 'role', title: selected.moment === 'nao-sei' ? 'Uma profissão para explorar' : 'Cargo desejado' },
    { key: 'skills', title: 'Suas habilidades' },
    { key: 'summary', title: 'Sua trajetória' },
  ];
  const current = steps[Math.min(step, steps.length - 1)];
  const update = (key, value) => setDraft((current) => ({ ...current, [key]: value }));
  const updateOnboarding = (key, value) => setDraft((current) => ({
    ...current,
    onboarding: { ...current.onboarding, [key]: value },
  }));
  const updateDetail = (key, value) => setDraft((current) => ({
    ...current,
    onboarding: {
      ...current.onboarding,
      details: { ...current.onboarding.details, [key]: value },
    },
  }));
  const setArea = (value) => setDraft((current) => ({
    ...current,
    onboarding: {
      ...current.onboarding,
      area: value,
      role: current.onboarding.area === value ? current.onboarding.role : '',
    },
  }));
  const addTag = (value) => {
    const next = normalizeSkillTags([...draft.featuredSkills, value]);
    if (next.length !== draft.featuredSkills.length) {
      update('featuredSkills', next);
      setTagInput('');
    }
  };
  const removeTag = (value) => update(
    'featuredSkills',
    draft.featuredSkills.filter((tag) => tag !== value),
  );
  const save = () => {
    try {
      const next = validateProfessionalProfile({
        ...draft,
        skills: draft.featuredSkills.join(', '),
        onboarding: { ...selected, completed: true },
      });
      onSave(next);
      setOpen(false);
      setError('');
    } catch (cause) {
      setError(cause.message);
    }
  };

  const advance = () => {
    if (current.key === 'moment' && !selected.moment) return setError('Escolha seu momento profissional.');
    if (current.kind === 'branch' && !selected.details[current.key]) return setError('Selecione uma resposta para continuar.');
    if (current.key === 'area' && !selected.area) return setError('Escolha uma área.');
    if (current.key === 'role' && !selected.role.trim() && selected.moment !== 'nao-sei') return setError('Informe o cargo desejado.');
    setError('');
    return setStep((value) => Math.min(steps.length - 1, value + 1));
  };
  const start = () => {
    setDraft(normalizeProfessionalProfile(profile));
    setStep(ready ? steps.length - 1 : 0);
    setOpen(true);
    setError('');
  };
  const canSave = selected.moment
    && selected.area
    && (selected.role.trim() || selected.moment === 'nao-sei')
    && branches.every((item) => selected.details[item.key]);

  return (
    <section className="nexo-professional-profile nexo-career-agent" aria-label="Agente de perfil profissional">
      <div className={`nexo-career-head${ready ? ' is-ready' : ''}`}>
        <div>
          <span className="nexo-career-eyebrow">PERFIL PROFISSIONAL</span>
          <h3>{ready ? (normalized.headline || normalized.onboarding.role || 'Sua fase profissional') : 'Descubra sua fase profissional'}</h3>
          <p>
            {ready
              ? `${normalized.onboarding.area || 'Área não definida'} · ${normalized.featuredSkills.join(' · ') || 'Adicione habilidades em destaque'}`
              : 'Responda algumas perguntas para construir seu resumo profissional.'}
          </p>
        </div>
        <button type="button" onClick={() => (open ? setOpen(false) : start())} aria-expanded={open}>
          {open ? 'Fechar' : ready ? 'Editar perfil' : 'Começar'} <span aria-hidden="true">{open ? '−' : '→'}</span>
        </button>
      </div>
      {ready && !open && (
        <div className="nexo-career-summary">
          <p>{normalized.summary || 'Seu objetivo profissional aparecerá aqui.'}</p>
          <div className="nexo-career-tags">
            {normalized.featuredSkills.map((tag) => <span key={tag}>{tag}</span>)}
          </div>
          {actionPlan && (
            <div className="nexo-independent-plan">
              <strong>Plano de atuação</strong>
              <div><span>Serviço/produto</span><p>{actionPlan.service}</p></div>
              <div><span>Público</span><p>{actionPlan.client}</p></div>
              <div><span>Canal</span><p>{actionPlan.channel}</p></div>
              <div><span>Oferta inicial</span><p>{actionPlan.offer}</p></div>
              <div><span>Entrega inicial</span><p>{actionPlan.deliverable}</p></div>
              <div><span>Primeira ação</span><p>{actionPlan.firstAction}</p></div>
            </div>
          )}
        </div>
      )}
      {open && (
        <div className="nexo-career-wizard">
          <div className="nexo-career-progress">
            <span>Etapa {step + 1} de {steps.length}</span>
            <span>{Math.round(((step + 1) / steps.length) * 100)}%</span>
          </div>
          <div className="nexo-career-progress-track">
            <div style={{ width: `${((step + 1) / steps.length) * 100}%` }} />
          </div>
          <h4>{current.title}</h4>
          {current.key === 'moment' && (
            <div className="nexo-career-choices">
              {CAREER_MOMENTS.map((item) => (
                <button
                  type="button"
                  key={item.id}
                  aria-pressed={selected.moment === item.id}
                  onClick={() => {
                    updateOnboarding('moment', item.id);
                    setError('');
                  }}
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}
          {current.key === 'area' && (
            <div className="nexo-career-chips">
              {CAREER_AREAS.map((item) => (
                <button type="button" key={item} aria-pressed={selected.area === item} onClick={() => setArea(item)}>
                  {item}
                </button>
              ))}
            </div>
          )}
          {current.key === 'role' && (
            <>
              <p className="nexo-career-help">Escolha uma sugestão ou escreva seu cargo.</p>
              <div className="nexo-career-chips">
                {(CAREER_ROLES[selected.area] || []).map((item) => (
                  <button type="button" key={item} aria-pressed={selected.role === item} onClick={() => updateOnboarding('role', item)}>
                    {item}
                  </button>
                ))}
              </div>
              <label className="nexo-career-field">
                Cargo personalizado
                <input maxLength={160} value={selected.role} onChange={(event) => updateOnboarding('role', event.target.value)} placeholder="Ex.: Desenvolvedor Front-End Júnior" />
              </label>
            </>
          )}
          {current.kind === 'branch' && (
            <>
              <p className="nexo-career-help">
                Não existe resposta certa. Escolha a opção mais próxima da sua realidade; você poderá alterá-la depois.
              </p>
              <div className="nexo-career-choices">
                {current.options.map((item) => (
                  <button
                    type="button"
                    key={item}
                    aria-pressed={selected.details[current.key] === item}
                    onClick={() => updateDetail(current.key, item)}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </>
          )}
          {current.key === 'skills' && (
            <>
              <p className="nexo-career-help">Escolha até três habilidades que representem sua atuação ou objetivo.</p>
              <div className="nexo-career-tags">
                {draft.featuredSkills.map((tag) => (
                  <button type="button" key={tag} onClick={() => removeTag(tag)} aria-label={`Remover ${tag}`}>
                    {tag} ×
                  </button>
                ))}
              </div>
              <p className="nexo-career-help">{draft.featuredSkills.length}/{MAX_FEATURED_SKILLS} selecionadas</p>
              <div className="nexo-career-chips">
                {SKILL_SUGGESTIONS
                  .filter((tag) => !draft.featuredSkills.some((item) => item.toLowerCase() === tag.toLowerCase()))
                  .map((tag) => (
                    <button type="button" key={tag} disabled={draft.featuredSkills.length >= MAX_FEATURED_SKILLS} onClick={() => addTag(tag)}>
                      + {tag}
                    </button>
                  ))}
              </div>
              <div className="nexo-career-add">
                <input
                  aria-label="Nova habilidade"
                  maxLength={40}
                  value={tagInput}
                  onChange={(event) => setTagInput(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      event.preventDefault();
                      addTag(tagInput);
                    }
                  }}
                  placeholder="Outra habilidade"
                />
                <button type="button" disabled={!tagInput.trim() || draft.featuredSkills.length >= MAX_FEATURED_SKILLS} onClick={() => addTag(tagInput)}>
                  Adicionar
                </button>
              </div>
            </>
          )}
          {current.key === 'summary' && (
            <>
              <p className="nexo-career-help">Um rascunho baseado nas suas respostas. Revise antes de salvar.</p>
              <label className="nexo-career-field">
                Objetivo profissional
                <textarea
                  rows={3}
                  maxLength={PROFILE_LIMITS.summary}
                  value={draft.summary}
                  placeholder={generateCareerSummary(draft)}
                  onChange={(event) => update('summary', event.target.value)}
                />
              </label>
              <button type="button" className="nexo-career-suggest" onClick={() => update('summary', generateCareerSummary(draft))}>
                Gerar sugestão de objetivo
              </button>
              <div className="nexo-career-fields">
                {[
                  ['name', 'Nome'], ['headline', 'Título profissional'], ['location', 'Localização'],
                  ['email', 'E-mail'], ['phone', 'Telefone'], ['links', 'Links profissionais'],
                  ['experience', 'Experiência profissional'], ['education', 'Formação'],
                ].map(([key, label]) => (
                  <label key={key} className="nexo-career-field">
                    {label}
                    {['experience', 'education', 'links'].includes(key) ? (
                      <textarea rows={2} value={draft[key]} onChange={(event) => update(key, event.target.value)} maxLength={PROFILE_LIMITS[key]} />
                    ) : (
                      <input value={draft[key]} onChange={(event) => update(key, event.target.value)} maxLength={PROFILE_LIMITS[key]} />
                    )}
                  </label>
                ))}
              </div>
              <p className="nexo-career-help">{profileCompletion(draft)} de 7 informações preenchidas.</p>
            </>
          )}
          {error && <p role="alert" className="nexo-job-error">{error}</p>}
          <div className="nexo-career-actions">
            <button type="button" className="nexo-career-back" onClick={() => (step ? setStep((current) => current - 1) : setOpen(false))}>
              {step ? 'Voltar' : 'Cancelar'}
            </button>
            {current.key !== 'summary' ? (
              <button type="button" className="nexo-career-next" onClick={advance}>Continuar →</button>
            ) : (
              <button type="button" className="nexo-career-next" disabled={!canSave} onClick={save}>Salvar perfil</button>
            )}
          </div>
          <p className="nexo-career-help">Informações salvas apenas ao concluir. Nada é enviado automaticamente.</p>
        </div>
      )}
    </section>
  );
}

function ApplicationPreparation({ job, professionalProfile, onChange, showRequirements = true }) {
  const saved = normalizePreparation(job);
  const [open, setOpen] = React.useState(false);
  const [resume, setResume] = React.useState(saved.resume);
  const [resumeFile, setResumeFile] = React.useState(saved.resumeFile);
  const [coverLetter, setCoverLetter] = React.useState(saved.coverLetter);
  const [requirements, setRequirements] = React.useState(saved.requirements);
  const [newRequirement, setNewRequirement] = React.useState('');
  const [error, setError] = React.useState('');

  React.useEffect(() => {
    const next = normalizePreparation(job);
    setResume(next.resume);
    setResumeFile(next.resumeFile);
    setCoverLetter(next.coverLetter);
    setRequirements(next.requirements);
    setError('');
  }, [job.id, job.applicationPreparation]);

  const addRequirement = () => {
    const text = newRequirement.trim();
    if (!text || text.length > 200 || requirements.length >= 3) return;
    setRequirements((current) => [
      ...current,
      {
        id: globalThis.crypto?.randomUUID?.() || `${Date.now()}-${current.length}`,
        text,
        done: false,
      },
    ]);
    setNewRequirement('');
  };

  const attachResume = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const extension = `.${file.name.split('.').pop()?.toLowerCase()}`;
    if (!['.pdf', '.txt', '.json'].includes(extension) || file.size > 5 * 1024 * 1024) {
      setError('Anexe um arquivo PDF, TXT ou JSON de até 5 MB.');
      event.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setResume('');
      setResumeFile({
        name: file.name,
        type: file.type,
        size: file.size,
        data: String(reader.result),
      });
      setError('');
    };
    reader.onerror = () => setError('Não foi possível ler o arquivo anexado.');
    reader.readAsDataURL(file);
  };

  const persist = (event) => {
    event.preventDefault();
    try {
      const prepared = savePreparation(job, {
        resume, resumeFile, coverLetter, requirements,
      });
      const hasResume = Boolean(prepared.applicationPreparation.resume || prepared.applicationPreparation.resumeFile);
      const next = hasResume && prepared.applicationPreparation.coverLetter
        ? setPreparationReviewed(prepared, true)
        : prepared;
      onChange(next);
      setError('');
    } catch (cause) {
      setError(cause.message);
    }
  };

  const review = () => {
    try {
      onChange(setPreparationReviewed(job, !saved.reviewed));
      setError('');
    } catch (cause) {
      setError(cause.message);
    }
  };

  const useProfile = () => {
    const text = profileResumeText(normalizeProfessionalProfile(professionalProfile));
    if (!text) return;
    if ((resume.trim() || resumeFile)
      && !window.confirm('Substituir o currículo deste rascunho pelo perfil profissional?')) return;
    setResume(text);
    setResumeFile(null);
    setError('');
  };

  const dirty = resume.trim() !== saved.resume
    || JSON.stringify(resumeFile) !== JSON.stringify(saved.resumeFile)
    || coverLetter.trim() !== saved.coverLetter
    || JSON.stringify(requirements) !== JSON.stringify(saved.requirements);

  return (
    <section className="nexo-preparation" aria-label={`Preparação para ${job.title}`}>
      <button
        type="button"
        className="nexo-preparation-toggle"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
      >
        Preparar candidatura
        <span>{saved.reviewed ? '✓ Revisada' : 'Rascunho'} {open ? '−' : '+'}</span>
      </button>
      {open && (
        <div className="nexo-preparation-body">
          <p className="nexo-preparation-hint">
            Cole versões específicas de seu currículo e carta para esta vaga. Tudo fica salvo localmente.
            Nenhuma candidatura será enviada.
          </p>
          <form onSubmit={persist} className="nexo-preparation-form">
            <button
              type="button"
              className="nexo-preparation-import"
              onClick={useProfile}
              disabled={!profileResumeText(normalizeProfessionalProfile(professionalProfile))}
            >
              Usar perfil no currículo
            </button>
            <label>
              Currículo adaptado
              <span className="nexo-preparation-file-control">
                <input
                  type="file"
                  accept=".pdf,.txt,.json,application/pdf,text/plain,application/json"
                  onChange={attachResume}
                  aria-label="Anexar currículo em PDF, TXT ou JSON"
                />
                <Paperclip size={17} aria-hidden="true" />
                <span>{resumeFile?.name || (resume ? 'Currículo em texto salvo' : 'Anexar PDF, TXT ou JSON')}</span>
              </span>
            </label>
            <label>
              Carta de apresentação
              <textarea
                rows={5}
                maxLength={10000}
                value={coverLetter}
                onChange={(event) => setCoverLetter(event.target.value)}
                placeholder="Escreva sua apresentação para esta oportunidade"
              />
            </label>
            {showRequirements && (
              <fieldset>
                <legend>
                  Requisitos da vaga ({requirements.filter((item) => item.done).length}/{requirements.length})
                </legend>
                {requirements.map((item) => (
                  <div key={item.id} className="nexo-preparation-requirement">
                    <label>
                      <button
                        type="button"
                        className={`nexo-preparation-switch${item.done ? ' is-on' : ''}`}
                        role="switch"
                        aria-checked={item.done}
                        aria-label={`${item.done ? 'Concluído' : 'Pendente'}: ${item.text}`}
                        onClick={() => setRequirements((current) => current.map((entry) => (
                          entry.id === item.id ? { ...entry, done: !entry.done } : entry
                        )))}
                      >
                        <span />
                      </button>
                      <span>{item.text}</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setRequirements((current) => (
                        current.filter((entry) => entry.id !== item.id)
                      ))}
                      aria-label={`Remover ${item.text}`}
                    >
                      ×
                    </button>
                  </div>
                ))}
                <div className="nexo-preparation-add">
                  <input
                    aria-label="Novo requisito"
                    maxLength={200}
                    value={newRequirement}
                    onChange={(event) => setNewRequirement(event.target.value)}
                    placeholder="Ex.: React e JavaScript"
                  />
                  <button
                    type="button"
                    onClick={addRequirement}
                    disabled={!newRequirement.trim() || requirements.length >= 3}
                  >
                    Adicionar
                  </button>
                </div>
              </fieldset>
            )}
            {error && <p className="nexo-job-error" role="alert">{error}</p>}
            <button type="submit" className="nexo-preparation-save" disabled={!dirty}>
              <FloppyDisk size={16} aria-hidden="true" />
              Salvar preparação
            </button>
          </form>
          <div className="nexo-preparation-review">
            <p>
              {dirty
                ? 'Salve as alterações antes de revisar.'
                : saved.reviewed
                  ? 'Preparação revisada. Você pode desmarcar para corrigir.'
                  : 'Revise o conteúdo antes de marcar como pronto.'}
            </p>
            <button
              type="button"
              disabled={dirty || ((!saved.resume && !saved.resumeFile) || !saved.coverLetter)}
              onClick={review}
            >
              {saved.reviewed ? 'Preparação pronta · Desmarcar' : 'Marcar como revisada'}
            </button>
          </div>
          <p className="nexo-preparation-hint">
            A revisão não altera a etapa da candidatura e não autoriza envio automático.
          </p>
        </div>
      )}
    </section>
  );
}

export default function Jobs() {
  const { jobs, setJobs, setNotice } = useNexo();
  const [professionalProfile, setProfessionalProfile] = useStored(
    'professional-profile',
    normalizeProfessionalProfile({}),
  );
  const [storedCustomCategories, setCustomCategories] = useStored('job-categories', []);
  const customCategories = Array.isArray(storedCustomCategories)
    ? storedCustomCategories.filter((item) => typeof item === 'string' && item.trim())
    : [];
  const [category, setCategory] = React.useState('');
  const [source, setSource] = React.useState('');
  const [status, setStatus] = React.useState('Todas');
  const [editor, setEditor] = React.useState(null);
  const [expanded, setExpanded] = React.useState(null);
  const [showAll, setShowAll] = React.useState(false);
  const [showCareerGuide, setShowCareerGuide] = React.useState(false);
  const journey = careerJourney(professionalProfile);
  const portalReady = canAccessJobPortal(professionalProfile);
  const profile = normalizeProfessionalProfile(professionalProfile);
  const hasJobFilter = Boolean(source || category);
  const filtered = hasJobFilter ? filterJobs(jobs, { category, source, status }) : [];
  const hasTrackedJobs = jobs.some((job) => (
    isManualJob(job)
    || (isCommunityJob(job) && Array.isArray(job.applicationEvents) && job.applicationEvents.length > 0)
  ));
  const pipeline = pipelineCounts(jobs.filter(isApplicationRecord));

  React.useEffect(() => {
    if (!showCareerGuide || journey !== 'employment' || !portalReady) return undefined;
    const frame = requestAnimationFrame(() => {
      document.getElementById('nexo-career-guide')?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [showCareerGuide, journey, portalReady]);

  const openNew = () => {
    setEditor({ mode: 'create' });
    setExpanded(null);
  };

  const openCommunityJobs = () => {
    setSource('community');
    setCategory('Todas');
    setStatus('Todas');
    setShowAll(false);
    requestAnimationFrame(() => {
      document.getElementById('nexo-opportunities')?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    });
  };

  const save = (values) => {
    if (editor?.mode === 'edit') {
      setJobs((current) => current.map((job) => (
        job.id === editor.job.id ? editJob(job, values) : job
      )));
      setNotice('Oportunidade atualizada localmente.');
    } else {
      setJobs((current) => [createJob(values), ...current]);
      setNotice('Oportunidade cadastrada localmente.');
    }
    setEditor(null);
  };

  const addJobCategory = (category) => {
    setCustomCategories((current) => {
      const categories = Array.isArray(current) ? current : [];
      return (
        categories.includes(category) || categories.length >= 3 ? categories : [...categories, category]
      );
    });
  };

  const renameJobCategory = (currentName, nextName) => {
    setCustomCategories((current) => (
      Array.isArray(current)
        ? current.map((category) => (category === currentName ? nextName : category))
        : current
    ));
    setJobs((current) => current.map((job) => (
      job.category === currentName ? { ...job, category: nextName, updatedAt: Date.now() } : job
    )));
  };

  const deleteJobCategory = (category) => {
    setCustomCategories((current) => (
      Array.isArray(current) ? current.filter((item) => item !== category) : current
    ));
    setJobs((current) => current.map((job) => (
      job.category === category ? { ...job, category: 'Outros', updatedAt: Date.now() } : job
    )));
  };

  const remove = (job) => {
    if (!isManualJob(job)) return;
    if (!window.confirm(`Excluir a vaga "${job.title}"?`)) return;
    setJobs((current) => current.filter((item) => item.id !== job.id));
    setExpanded(null);
    setNotice('Vaga excluída.');
  };

  const updateJob = (updated, message) => {
    setJobs((current) => current.map((item) => (item.id === updated.id ? updated : item)));
    setNotice(message);
  };

  return (
    <section className="nexo-jobs-portal">
      <header className="nexo-jobs-header">
        <span>CARREIRA</span>
        <h2>Sua jornada profissional.</h2>
        <p>Construa seu perfil e acesse as ferramentas adequadas ao seu momento profissional.</p>
      </header>
      <ProfessionalProfile
        profile={professionalProfile}
        onSave={(value) => {
          setProfessionalProfile(value);
          setShowCareerGuide(true);
          setNotice('Perfil profissional salvo localmente.');
        }}
      />
      {showCareerGuide && journey === 'employment' && portalReady && (
        <section className="nexo-career-guide" id="nexo-career-guide" aria-label="Como usar as oportunidades">
          <div className="nexo-career-guide-icon" aria-hidden="true">
            <Compass size={22} weight="duotone" />
          </div>
          <div>
            <span className="nexo-career-guide-eyebrow">PRÓXIMO PASSO</span>
            <h3>Explore suas oportunidades</h3>
            <p>
              Navegue pelas vagas disponíveis e compartilhadas. Em cada card, abra os detalhes
              para analisar a compatibilidade, preparar a candidatura e acompanhar o status da oportunidade.
            </p>
          </div>
        </section>
      )}
      {journey === 'exploration' && (
        <section className="nexo-professional-profile nexo-career-agent nexo-exploration-journey" aria-label="Exploração profissional">
          <h3>Descubra possibilidades</h3>
          <p>Explore interesses e experiências curtas antes de decidir procurar vagas.</p>
          <p className="nexo-journey-objective">{profile.summary || 'Seu resumo de exploração aparecerá aqui após o onboarding.'}</p>
          <div className="nexo-journey-facts">
            {[
              ['interest', 'Interesse'], ['preference', 'Como explorar'], ['nextAction', 'Próximo experimento'],
            ].map(([key, label]) => (
              <div key={key}><span>{label}</span><strong>{profile.onboarding.details[key] || 'A definir'}</strong></div>
            ))}
          </div>
        </section>
      )}
      {journey === 'onboarding' && (
        <section className="nexo-professional-profile nexo-career-agent nexo-profile-start" aria-label="Começar perfil profissional">
          <div className="nexo-profile-start-icon" aria-hidden="true">
            <UserCircle className="nexo-profile-start-glyph" size={28} weight="duotone" />
          </div>
          <div>
            <h3>Comece pelo seu perfil</h3>
            <p>Responda ao onboarding para escolher sua jornada. A descrição mostrará apenas as ferramentas adequadas ao seu objetivo informadas no seu perfil profissional.</p>
          </div>
        </section>
      )}
      {journey === 'employment' && !portalReady && (
        <section className="nexo-professional-profile nexo-career-agent nexo-employment-readiness" aria-label="Completar currículo">
          <h3>Complete seu currículo para liberar oportunidades</h3>
          <p>As vagas salvas e o acompanhamento ficam disponíveis após o preenchimento dos campos essenciais. Use <strong>Editar perfil</strong> acima.</p>
          <ul>
            {resumeRequirements(profile).map((item) => (
              <li key={item.key} className={item.complete ? 'is-complete' : 'is-pending'}>
                {item.complete
                  ? <CheckCircle size={18} weight="fill" aria-hidden="true" />
                  : <Circle size={18} aria-hidden="true" />}
                <span>{item.label}</span>
              </li>
            ))}
          </ul>
          <p className="hint">Seus registros de vagas anteriores continuam armazenados e serão exibidos quando seu currículo estiver completo.</p>
        </section>
      )}
      {portalReady && (
        <>
          <JobSearch
            onRegisterJob={openNew}
            onManageGoals={openCommunityJobs}
            sourceFilters={[
              { label: 'Todas', value: 'Todas' },
              { label: 'Minhas vagas', value: 'manual' },
              { label: 'Vagas da comunidade', value: 'community' },
            ]}
            categoryFilters={['Todas', ...JOB_CATEGORIES, ...customCategories]}
            activeSource={source}
            activeCategory={category}
            onSourceFilterChange={(value) => setSource((current) => (current === value ? '' : value))}
            onCategoryFilterChange={(value) => setCategory((current) => (current === value ? '' : value))}
          />
          {hasTrackedJobs && (
            <>
              <section className="nexo-job-pipeline" id="nexo-job-pipeline" aria-label="Resumo de candidaturas">
                <h3>ACOMPANHAMENTO</h3>
                <div className="nexo-job-pipeline-grid">
                  {pipeline.map(({ stage, count }) => (
                    <button
                      type="button"
                      key={stage}
                      aria-pressed={status === stage}
                      onClick={() => {
                        setStatus((current) => (current === stage ? 'Todas' : stage));
                        setShowAll(true);
                      }}
                    >
                      <strong>{count}</strong>
                      <span>{stage}</span>
                    </button>
                  ))}
                </div>
              </section>
            </>
          )}
          <Modal open={Boolean(editor)} onClose={() => setEditor(null)} variant="drawer">
            {editor && (
              <JobEditor
                key={editor.mode === 'edit' ? String(editor.job.id) : 'new'}
                job={editor.job}
                onSave={save}
                onCancel={() => setEditor(null)}
                customCategories={customCategories}
                onAddCategory={addJobCategory}
                onRenameCategory={renameJobCategory}
                onDeleteCategory={deleteJobCategory}
              />
            )}
          </Modal>
          <div className="section-head jobs-head" id="nexo-opportunities">
            <h3>OPORTUNIDADES ({filtered.length})</h3>
            {hasTrackedJobs && (
              <label className="nexo-jobs-status">
                Situação
                <select value={status} onChange={(event) => setStatus(event.target.value)}>
                  <option>Todas</option>
                  {JOB_STATUSES.map((item) => <option key={item}>{item}</option>)}
                </select>
              </label>
            )}
            {filtered.length > 3 && (
              <button className="text-action" type="button" onClick={() => setShowAll((value) => !value)}>
                {showAll ? 'Ver menos' : 'Ver todas'}
              </button>
            )}
          </div>
          <div className="nexo-jobs-list">
            {!hasJobFilter ? (
              <div className="nexo-jobs-empty">Aguardando seleção do filtro de vagas</div>
            ) : filtered.length === 0 ? (
              <div className="nexo-jobs-empty">Nenhuma vaga encontrada. Cadastre uma oportunidade ou ajuste os filtros.</div>
            ) : filtered.slice(0, showAll ? undefined : 3).map((job) => (
              <article
                className={`nexo-jobs-item${job.source === 'community'
                  && job.status === 'Encerrada'
                  && job.applicationEvents?.some((event) => event.details?.trim())
                  || isManualJob(job) && job.status === 'Encerrada'
                  ? ' is-completed-opportunity'
                  : ''}`}
                key={job.id}
              >
                <div className="nexo-jobs-item-top">
                  <div>
                    <strong>{job.title}</strong>
                    <p>{job.company} · {job.location || 'Local não informado'}</p>
                  </div>
                  <span className="nexo-jobs-tag">{jobLabel(job)}</span>
                </div>
                {((job.source === 'community'
                  && job.status === 'Encerrada'
                  && job.applicationEvents?.some((event) => event.details?.trim()))
                  || (isManualJob(job) && job.status === 'Encerrada')) && (
                    <span className="nexo-jobs-completed-label">
                      {isManualJob(job) ? 'Oportunidade encerrada' : 'Acompanhamento concluído'}
                    </span>
                  )}
                <p className="nexo-jobs-meta">
                  {job.category || 'Outros'} · {job.modality || job.type || 'Não informado'}
                  {job.salary ? ` · ${job.salary}` : ''}
                </p>
                {job.source === 'community' && (
                  <p className="nexo-jobs-shared-by">
                    Compartilhada por {job.createdBy?.displayName || 'outro usuário'}
                  </p>
                )}
                <div className="nexo-jobs-item-actions">
                  <button
                    type="button"
                    onClick={() => setExpanded((id) => (id === job.id ? null : job.id))}
                    aria-expanded={expanded === job.id}
                  >
                    {expanded === job.id ? 'Ocultar detalhes' : 'Ver detalhes'}
                  </button>
                  {isManualJob(job) && (
                    <button type="button" onClick={() => setEditor({ mode: 'edit', job })}>Editar</button>
                  )}
                </div>
                {expanded === job.id && (
                  <div className="nexo-jobs-details">
                    <p><b>Situação:</b> {job.status || 'Não definida'}</p>
                    {job.description && <p>{job.description}</p>}
                    {job.notes && <p><b>Notas:</b> {job.notes}</p>}
                    {job.url && <a href={job.url} target="_blank" rel="noopener noreferrer">Abrir anúncio original ↗</a>}
                    {isCommunityJob(job) && (
                      <JobCompatibility
                        profile={professionalProfile}
                        job={job}
                      />
                    )}
                    {isCommunityJob(job) && (
                      <ApplicationPreparation
                        job={job}
                        professionalProfile={professionalProfile}
                        showRequirements={false}
                        onChange={(updated) => updateJob(updated, 'Preparação salva localmente.')}
                      />
                    )}
                    {isCommunityJob(job) && (
                      <ApplicationTracker
                        job={job}
                        onChange={(updated) => updateJob(updated, 'Acompanhamento atualizado localmente.')}
                      />
                    )}
                    {isManualJob(job) && (
                      <button type="button" className="nexo-jobs-delete" onClick={() => remove(job)}>
                        Excluir vaga
                      </button>
                    )}
                  </div>
                )}
              </article>
            ))}
          </div>
          <p className="hint">Vagas adicionadas ficam salvas neste dispositivo e entram no backup JSON. Vagas de exemplo não representam anúncios verificados. Nenhuma candidatura é enviada.</p>
        </>
      )}
    </section>
  );
}
