import React from 'react';
import {
  normalizeProfessionalProfile, validateProfessionalProfile, PROFILE_LIMITS,
  generateCareerObjective, normalizeSkillTags, profileCompletion,
  generateCareerSummary, branchSteps, independentActionPlan,
  CAREER_MOMENTS, CAREER_AREAS, CAREER_ROLES, SKILL_SUGGESTIONS, MAX_FEATURED_SKILLS,
} from '../../lib/jobRecords.js';
import { switchCareerMoment } from '../../lib/careerModules.js';

export default function ProfessionalProfile({ profile, onSave, onConsentChange }) {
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
  const supportsCommunityComparison = !['freelance', 'nao-sei'].includes(normalized.onboarding.moment);
  const selected = draft.onboarding;
  const branches = branchSteps(selected.moment);
  const steps = [
    { key: 'moment', title: 'seu momento' },
    ...branches.map((item) => ({ ...item, kind: 'branch' })),
    { key: 'area', title: 'sua área' },
    { key: 'role', title: selected.moment === 'nao-sei' ? 'uma profissão para explorar' : 'cargo desejado' },
    { key: 'skills', title: 'suas habilidades' },
    { key: 'summary', title: 'sua trajetória' },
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
    if (current.key === 'moment' && !selected.moment) return setError('escolha seu momento profissional.');
    if (current.kind === 'branch' && !selected.details[current.key]) return setError('selecione uma resposta para continuar.');
    if (current.key === 'area' && !selected.area) return setError('escolha uma área.');
    if (current.key === 'role' && !selected.role.trim() && selected.moment !== 'nao-sei') return setError('informe o cargo desejado.');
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
    <section className="nexo-professional-profile nexo-career-agent" aria-label="agente de perfil profissional">
      <div className={`nexo-career-head${ready ? ' is-ready' : ''}`}>
        <div>
          <span className="nexo-career-eyebrow">perfil profissional</span>
          <h3>{ready ? (normalized.headline || normalized.onboarding.role || 'sua fase profissional') : 'descubra sua fase profissional'}</h3>
          <p>
            {ready
              ? `${normalized.onboarding.area || 'área não definida'} · ${normalized.featuredSkills.join(' · ') || 'adicione habilidades em destaque'}`
              : 'responda algumas perguntas para construir seu resumo profissional.'}
          </p>
        </div>
        <button
          type="button"
          className={!open
            ? (ready ? 'nexo-jobs-edit-button' : 'nexo-jobs-start-button')
            : 'nexo-jobs-close-button'}
          onClick={() => (open ? setOpen(false) : start())}
          aria-expanded={open}
        >
          {open ? 'fechar' : ready ? 'editar perfil' : 'começar'}
        </button>
      </div>
      {ready && !open && (
        <div className="nexo-career-summary">
          <p>{normalized.summary || 'seu objetivo profissional aparecerá aqui.'}</p>
          <div className="nexo-career-tags">
            {normalized.featuredSkills.map((tag) => <span key={tag}>{tag}</span>)}
          </div>
          {supportsCommunityComparison && (
            <label className="nexo-career-consent">
              <input
                className="nexo-career-toggle-input"
                type="checkbox"
                checked={normalized.compatibilityConsent}
                onChange={(event) => onConsentChange?.(event.target.checked)}
              />
              <span className="nexo-career-toggle" aria-hidden="true"><span /></span>
              <span>
                Comparar meu currículo com vagas da comunidade
                <small>
                  Usado apenas para calcular compatibilidade textual<br />
                  e priorizar oportunidades.
                </small>
              </span>
            </label>
          )}
          {actionPlan && (
            <div className="nexo-independent-plan">
              <strong>plano de atuação</strong>
              <div><span>serviço/produto</span><p>{actionPlan.service}</p></div>
              <div><span>público</span><p>{actionPlan.client}</p></div>
              <div><span>canal</span><p>{actionPlan.channel}</p></div>
              <div><span>oferta inicial</span><p>{actionPlan.offer}</p></div>
              <div><span>entrega inicial</span><p>{actionPlan.deliverable}</p></div>
              <div><span>primeira ação</span><p>{actionPlan.firstAction}</p></div>
            </div>
          )}
        </div>
      )}
      {open && (
        <div className="nexo-career-wizard">
          <div className="nexo-career-progress-row">
            <div className="nexo-career-progress-bar">
              <div
                className="nexo-career-progress-fill"
                style={{ width: `${((step + 1) / steps.length) * 100}%` }}
              />
            </div>
            <span className="nexo-career-progress-pct">
              {Math.round(((step + 1) / steps.length) * 100)}%
            </span>
          </div>
          <div className="nexo-career-progress-label">etapa {step + 1} de {steps.length}</div>
          <h4>{current.title}</h4>
          {current.key === 'moment' && (
            <div className="nexo-career-choices nexo-career-moment-choices">
              {CAREER_MOMENTS.map((item) => (
                <button
                  type="button"
                  key={item.id}
                  aria-pressed={selected.moment === item.id}
                  onClick={() => {
                    setDraft((current) => switchCareerMoment(current, item.id));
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
              <p className="nexo-career-help">escolha uma sugestão ou escreva seu cargo.</p>
              <div className="nexo-career-chips">
                {(CAREER_ROLES[selected.area] || []).map((item) => (
                  <button type="button" key={item} aria-pressed={selected.role === item} onClick={() => updateOnboarding('role', item)}>
                    {item}
                  </button>
                ))}
              </div>
              <label className="nexo-career-field">
                cargo personalizado
                <input maxLength={160} value={selected.role} onChange={(event) => updateOnboarding('role', event.target.value)} placeholder="ex.: desenvolvedor front-end júnior" />
              </label>
            </>
          )}
          {current.kind === 'branch' && (
            <>
              <p className="nexo-career-help">
                não existe resposta certa. escolha a opção mais próxima da sua realidade; você poderá alterá-la depois.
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
              <p className="nexo-career-help">escolha até três habilidades que representem sua atuação ou objetivo.</p>
              <div className="nexo-career-tags">
                {draft.featuredSkills.map((tag) => (
                  <button type="button" key={tag} onClick={() => removeTag(tag)} aria-label={`remover ${tag}`}>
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
                  aria-label="nova habilidade"
                  maxLength={40}
                  value={tagInput}
                  onChange={(event) => setTagInput(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      event.preventDefault();
                      addTag(tagInput);
                    }
                  }}
                  placeholder="outra habilidade"
                />
                <button
                  type="button"
                  className="nexo-career-add-action"
                  disabled={!tagInput.trim() || draft.featuredSkills.length >= MAX_FEATURED_SKILLS}
                  onClick={() => addTag(tagInput)}
                >
                  adicionar
                </button>
              </div>
            </>
          )}
          {current.key === 'summary' && (
            <>
              <p className="nexo-career-help">um rascunho baseado nas suas respostas. revise antes de salvar.</p>
              <label className="nexo-career-field">
                objetivo profissional
                <textarea
                  rows={3}
                  maxLength={PROFILE_LIMITS.summary}
                  value={draft.summary}
                  placeholder={generateCareerSummary(draft)}
                  onChange={(event) => update('summary', event.target.value)}
                />
              </label>
              <button type="button" className="nexo-career-suggest" onClick={() => update('summary', generateCareerSummary(draft))}>
                gerar sugestão de objetivo
              </button>
              <div className="nexo-career-fields">
                {[
                  ['name', 'nome'], ['headline', 'título profissional'], ['location', 'localização'],
                  ['email', 'e-mail'], ['phone', 'telefone'], ['links', 'links profissionais'],
                  ['experience', 'experiência profissional'], ['education', 'formação'],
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
              {step ? 'voltar' : 'cancelar'}
            </button>
            {current.key !== 'summary' ? (
              <button type="button" className="nexo-career-next nexo-career-continue focus-settings-save" onClick={advance}>continuar</button>
            ) : (
              <button type="button" className="nexo-career-next nexo-career-save" disabled={!canSave} onClick={save}>salvar perfil</button>
            )}
          </div>
          <p className="nexo-career-help nexo-career-save-note">informações salvas apenas ao concluir. nada é enviado automaticamente.</p>
        </div>
      )}
    </section>
  );
}
