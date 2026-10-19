import React from 'react';
import {
  CheckCircle, Circle, Compass, ShareNetwork, UserCircle,
} from '@phosphor-icons/react';
import JobSearch from '../components/JobSearch';
import JobEditor from '../components/JobEditor.jsx';
import Modal from '../components/Modal';
import { useNexo } from '../store/NexoContext';
import { useStored } from '../hooks/useStored';
import {
  archiveJob, createJob, editJob, filterJobs, isManualJob, isApplicationRecord, isCommunityVisible, isTrackableJob, jobLabel, setCommunityVisibility, JOB_CATEGORIES, JOB_STATUSES,
  normalizeProfessionalProfile,
  careerJourney, canAccessJobPortal, resumeRequirements,
} from '../lib/jobRecords.js';
import ApplicationTracker from '../components/ApplicationTracker.jsx';
import JobCompatibility from '../components/JobCompatibility.jsx';
import { pipelineCounts } from '../lib/applicationTracking.js';
import {
  compareProfileToJob, discoverJobs, explainJobRelevance, rankJobsForProfile,
} from '../lib/jobMatching.js';
import CareerProfileWizard from '../components/CareerProfileWizard.jsx';
import JobPreferences from '../components/JobPreferences.jsx';
import { normalizeJobPreferences } from '../lib/jobPreferences.js';
import CareerApplicationPreparation from '../components/CareerApplicationPreparation.jsx';
import '../styles/jobPortal.css';

export default function Jobs() {
  const { jobs, setJobs, setNotice } = useNexo();
  const [professionalProfile, setProfessionalProfile] = useStored(
    'professional-profile',
    normalizeProfessionalProfile({}),
  );
  const [storedJobPreferences, setJobPreferences] = useStored(
    'job-preferences',
    normalizeJobPreferences(),
  );
  const preferences = React.useMemo(
    () => normalizeJobPreferences(storedJobPreferences),
    [storedJobPreferences],
  );
  const [storedCustomCategories, setCustomCategories] = useStored('job-categories', []);
  const customCategories = Array.isArray(storedCustomCategories)
    ? storedCustomCategories.filter((item) => typeof item === 'string' && item.trim())
    : [];
  const [category, setCategory] = React.useState('Todas');
  const [source, setSource] = React.useState('Todas');
  const [search, setSearch] = React.useState('');
  const [status, setStatus] = React.useState('Todas');
  const [editor, setEditor] = React.useState(null);
  const [unavailableJob, setUnavailableJob] = React.useState(null);
  const [expanded, setExpanded] = React.useState(null);
  const [showAll, setShowAll] = React.useState(false);
  const [showCareerGuide, setShowCareerGuide] = React.useState(false);
  const [recommendedOnly, setRecommendedOnly] = React.useState(false);
  const journey = careerJourney(professionalProfile);
  const portalReady = canAccessJobPortal(professionalProfile);
  const profile = normalizeProfessionalProfile(professionalProfile);
  const filtered = rankJobsForProfile(filterJobs(jobs, {
    search, category, source, status,
  }), profile);
  const recommendations = React.useMemo(
    () => discoverJobs(jobs, profile, preferences),
    [jobs, profile, preferences],
  );
  const displayedJobs = React.useMemo(() => {
    if (!recommendedOnly) return filtered;
    const ranks = new Map(recommendations.map((entry, index) => [entry.job, index]));
    return filtered.filter((job) => ranks.has(job)).sort((a, b) => ranks.get(a) - ranks.get(b));
  }, [filtered, recommendedOnly, recommendations]);
  const hasTrackedJobs = jobs.some(isApplicationRecord);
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

  const share = (job) => {
    const nextVisible = !job.communityVisible;
    const action = nextVisible ? 'compartilhar' : 'remover da comunidade';
    if (!window.confirm(`Deseja ${action} a vaga "${job.title}"?`)) return;
    try {
      updateJob(
        setCommunityVisibility(job, nextVisible),
        nextVisible
          ? 'Vaga visível localmente na comunidade.'
          : 'Vaga removida da visualização da comunidade.',
      );
      setExpanded(null);
    } catch (cause) {
      setNotice(cause.message);
    }
  };

  const archive = (job) => {
    if (!window.confirm(`Arquivar a vaga "${job.title}"?`)) return;
    try {
      updateJob(archiveJob(job), 'Vaga encerrada arquivada.');
      setExpanded(null);
    } catch (cause) {
      setNotice(cause.message);
    }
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
      <CareerProfileWizard
        profile={professionalProfile}
        onConsentChange={(allowed) => setProfessionalProfile((current) => ({
          ...current,
          compatibilityConsent: allowed,
        }))}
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
            search={search}
            onSearchChange={(value) => { setSearch(value); setShowAll(false); }}
            sourceFilters={[
              { label: 'Todas', value: 'Todas' },
              { label: 'Minhas vagas', value: 'manual' },
              { label: 'Vagas da comunidade', value: 'community' },
            ]}
            categoryFilters={['Todas', ...JOB_CATEGORIES, ...customCategories]}
            activeSource={source}
            activeCategory={category}
            onSourceFilterChange={(value) => { setSource(value); setStatus('Todas'); setShowAll(false); }}
            onCategoryFilterChange={(value) => { setCategory(value); setShowAll(false); }}
          >
            <JobPreferences
              value={preferences}
              onChange={(next) => {
                setJobPreferences(next);
                setNotice('Preferências salvas localmente.');
              }}
            />
          </JobSearch>
          <section className="nexo-future-feature" aria-label="Feature planejada">
            <span>NOVIDADE PLANEJADA</span>
            <strong>Conexões externas e candidatura automática</strong>
            <p>
              O aplicativo ainda não se conecta a plataformas externas nem envia candidaturas.
              Essa evolução será implementada em uma etapa futura, com controle explícito do usuário.
            </p>
          </section>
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
                        setSource('community');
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
          <Modal open={Boolean(unavailableJob)} onClose={() => setUnavailableJob(null)} variant="drawer">
            <section className="nexo-job-not-found" aria-labelledby="nexo-job-not-found-title">
              <span className="nexo-job-not-found-code">404</span>
              <h2 id="nexo-job-not-found-title">Vaga indisponível</h2>
              <p>
                O anúncio de <strong>{unavailableJob?.title}</strong> ainda não está disponível
                fora do banco local. O link será conectado quando a publicação comunitária real for implementada.
              </p>
              <button type="button" onClick={() => setUnavailableJob(null)}>Voltar para as vagas</button>
            </section>
          </Modal>
          <div className="section-head jobs-head" id="nexo-opportunities">
            <h3>OPORTUNIDADES ({displayedJobs.length})</h3>
            {hasTrackedJobs && (
              <label className="nexo-jobs-status">
                Situação
                <select value={status} onChange={(event) => setStatus(event.target.value)}>
                  <option>Todas</option>
                  {JOB_STATUSES.map((item) => <option key={item}>{item}</option>)}
                  <option>Arquivadas</option>
                </select>
              </label>
            )}
            {displayedJobs.length > 3 && (
              <button className="text-action" type="button" onClick={() => setShowAll((value) => !value)}>
                {showAll ? 'Ver menos' : 'Ver todas'}
              </button>
            )}
          </div>
          <section className="nexo-discovery" aria-label="Descoberta personalizada">
            <div>
              <strong>Para o seu perfil</strong>
              <p>{!profile.compatibilityConsent
                ? 'Ative a comparação no perfil para receber sugestões locais.'
                : `${recommendations.length} oportunidade(s) com sinais de afinidade no dispositivo.`}</p>
            </div>
            <button
              type="button"
              aria-pressed={recommendedOnly}
              disabled={!profile.compatibilityConsent}
              onClick={() => {
                setRecommendedOnly((current) => !current);
                setShowAll(false);
              }}
            >
              {recommendedOnly ? 'Mostrar todas' : 'Ver sugestões'}
            </button>
          </section>
          <div className="nexo-jobs-list">
            {displayedJobs.length === 0 ? (
              <div className="nexo-jobs-empty">
                {jobs.length === 0
                  ? 'Nenhuma oportunidade salva neste dispositivo.'
                  : recommendedOnly
                    ? 'Nenhuma sugestão corresponde aos filtros. Mostre todas as vagas ou atualize o perfil.'
                    : 'Nenhuma oportunidade corresponde aos filtros. Limpe a pesquisa ou escolha Todas.'}
              </div>
            ) : displayedJobs.slice(0, showAll ? undefined : 3).map((job) => (
              <article
                className={`nexo-jobs-item${job.status === 'Encerrada'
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
                {isTrackableJob(job) && portalReady && profile.compatibilityConsent && (() => {
                  const compatibility = compareProfileToJob(profile, job);
                  if (!compatibility.total) return null;
                  return (
                    <span className="nexo-jobs-compatibility">
                      <CheckCircle size={14} weight="fill" aria-hidden="true" />
                      {compatibility.percent}% de compatibilidade textual
                    </span>
                  );
                })()}
                {profile.compatibilityConsent && explainJobRelevance(profile, job, preferences).score > 0 && (
                  <div className="nexo-discovery-reasons" aria-label="Por que esta vaga aparece como sugestão">
                    <strong>Por que pode interessar?</strong>
                    <ul>
                      {explainJobRelevance(profile, job, preferences).reasons.map((reason) => (
                        <li key={reason.type}>{reason.label}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {isCommunityVisible(job) && (
                  <p className="nexo-jobs-shared-by">
                    Compartilhada pela rede
                  </p>
                )}
                {isCommunityVisible(job) && job.url && (
                  <a
                    className="nexo-jobs-community-link"
                    href={job.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(event) => {
                      event.preventDefault();
                      setUnavailableJob(job);
                    }}
                  >
                    Link da vaga ↗
                  </a>
                )}
                <div className="nexo-jobs-item-actions">
                  <div className="nexo-jobs-primary-actions">
                    <button
                      type="button"
                      onClick={() => setExpanded((id) => (id === job.id ? null : job.id))}
                      aria-expanded={expanded === job.id}
                    >
                      {expanded === job.id ? 'Ocultar detalhes' : 'Ver detalhes'}
                    </button>
                    {isCommunityVisible(job)
                      && job.status === 'Encerrada'
                      && Array.isArray(job.applicationEvents)
                      && job.applicationEvents.length > 0
                      && !job.archived && (
                        <button
                          type="button"
                          onClick={() => archive(job)}
                          aria-label="Arquivar vaga encerrada"
                          title="Arquivar vaga encerrada"
                        >
                          Arquivar
                        </button>
                    )}
                    {isManualJob(job) && (
                      <button type="button" onClick={() => setEditor({ mode: 'edit', job })}>Editar</button>
                    )}
                  </div>
                  {isManualJob(job) && job.status !== 'Encerrada' && (
                    <button
                      className={`nexo-jobs-share-action${job.communityVisible ? ' is-shared' : ''}`}
                      type="button"
                      onClick={() => share(job)}
                      aria-label={job.communityVisible ? 'Remover da comunidade' : 'Compartilhar na comunidade'}
                      title={job.communityVisible ? 'Remover da comunidade' : 'Compartilhar na comunidade'}
                    >
                      <ShareNetwork size={17} aria-hidden="true" />
                      <span className="nexo-jobs-share-copy">
                        <span className="nexo-jobs-share-status">
                          {job.communityVisible ? 'Compartilhada' : 'Não compartilhada'}
                        </span>
                        <span className="nexo-jobs-share-action-label">
                          · {job.communityVisible ? 'remover' : 'compartilhar'}
                          </span>
                      </span>
                    </button>
                  )}
                </div>
                {expanded === job.id && (
                  <div className="nexo-jobs-details">
                    <p><b>Situação:</b> {job.status || 'Não definida'}</p>
                    {job.description && <p>{job.description}</p>}
                    {job.notes && <p><b>Notas:</b> {job.notes}</p>}
                    {job.url && <a href={job.url} target="_blank" rel="noopener noreferrer">Abrir anúncio original ↗</a>}
                    {isTrackableJob(job) && (
                      <JobCompatibility
                        profile={professionalProfile}
                        job={job}
                      />
                    )}
                    {isTrackableJob(job) && (
                      <CareerApplicationPreparation
                        job={job}
                        professionalProfile={professionalProfile}
                        showRequirements={false}
                        onChange={(updated) => updateJob(updated, 'Preparação salva localmente.')}
                      />
                    )}
                    {isTrackableJob(job) && (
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
