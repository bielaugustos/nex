import React from 'react';
import {
  ArrowsClockwise, BookmarkSimple, CaretDown, CaretRight, CaretUp, CheckCircle, Circle, Compass, FolderSimple,
  DotsThree, Minus, Plus, PlusCircle, SlidersHorizontal, UserCircle,
} from '@phosphor-icons/react';
import JobSearch from '../features/jobs/JobSearch';
import JobEditor from '../features/jobs/JobEditor.jsx';
import Modal from '../components/Modal';
import { useNexo } from '../store/NexoContext';
import { useStored } from '../hooks/useStored';
import {
  archiveJob, createJob, editJob, filterJobs, isManualJob, isCommunityVisible, isTrackableJob, setCommunityVisibility, JOB_CATEGORIES, JOB_STATUSES,
  normalizeProfessionalProfile,
  careerJourney, canAccessJobPortal, resumeRequirements, generateCareerSummary,
} from '../lib/jobRecords.js';
import { careerShortcut } from '../lib/careerModules.js';
import CommunityTracking34_99 from '../features/jobs/CommunityTracking34_99.jsx';
import JobCompatibility from '../features/jobs/JobCompatibility.jsx';
import { pipelineCounts } from '../lib/applicationTracking.js';
import {
  compareProfileToJob, discoverJobs, explainJobRelevance, rankJobsForProfile,
} from '../lib/jobMatching.js';
import CareerProfileWizard from '../features/jobs/CareerProfileWizard.jsx';
import ProfessionalProfileCloud34_93 from '../features/jobs/ProfessionalProfileCloud34_93.jsx';
import JobPreferences from '../features/jobs/JobPreferences.jsx';
import CareerToolsSection from '../features/jobs/CareerToolsSection.jsx';
import JobTextEntry from '../features/jobs/JobTextEntry.jsx';
import ExternalJobFeed from '../features/jobs/ExternalJobFeed.jsx';
import JobReport33_12 from '../features/jobs/JobReport33_12.jsx';
import JobConsentMetrics35_05 from '../features/jobs/JobConsentMetrics35_05.jsx';
import { publishJob34_47, retractJob34_47, archiveJobPublication34_47 } from '../lib/jobPublicationService34_47.mjs';
// NEXO_34_47_PUBLICATION_SERVICE
import { shareWithIdentity34_21 } from '../lib/shareWithIdentity34_21.mjs';
import { saveJob34_55 } from '../lib/jobSave34_55.mjs';
import {
  publicTransition34_57,
  safelyReplaceLocalJob34_97,
  withdrawnTransition34_57,
} from '../lib/jobTransitions34_57.mjs';
// NEXO_34_57_TRANSITIONS
import JobQuota34_22 from '../features/jobs/JobQuota34_22.jsx';
import {
  withdrawOwnedPost34_27,
} from '../lib/communityManagement34_27.mjs';
// NEXO_34_29_MANAGEMENT
import { reconcileOwnedJob34_49 } from '../lib/jobReconciliationService34_49.mjs';
// NEXO_34_49_RECONCILIATION_SERVICE
import { deleteOwnedJob34_31 } from '../lib/safeDelete34_31.mjs';
// NEXO_34_31_SAFE_DELETE
// NEXO_34_51_WITHDRAWAL_SERVICE
// NEXO_34_35_WITHDRAWAL_JOURNAL
import {
  reviewOwnWithdrawals34_37,
  summarizeWithdrawals34_37,
} from '../lib/withdrawalReview34_37.mjs';
// NEXO_34_37_REVIEW
import {
  reviewOwnJobSync34_61,
} from '../lib/jobSyncReview34_61.mjs';
// NEXO_34_61_SYNC_REVIEW
import { summarizeJobSyncReview34_65 } from '../lib/jobSyncSummary34_65.mjs';
// NEXO_34_65_SYNC_SUMMARY
import { finalizeOwnWithdrawals34_41 } from '../lib/withdrawalUi34_41.mjs';
// NEXO_34_41_FINALIZE
import { supabase } from '../lib/supabaseClient.js';
import {
  deleteOwnedPublication35_01,
  fetchOwnedJobMetrics35_03,
  fetchOwnedPublications35_01,
  mergeOwnedJobMetrics35_03,
  reconcileOwnedPublications35_01,
} from '../lib/ownedPublication35_01.mjs';
import { normalizeJobPreferences } from '../lib/jobPreferences.js';
import {
  interestKey, interestSummary, normalizeInterests, setJobInterest,
} from '../lib/jobInterest.js';
import {
  diversifyRecommendations, isJobHidden, normalizeHiddenJobs, setJobHidden,
} from '../lib/jobDiscoveryControls.js';
import CareerApplicationPreparation from '../features/jobs/CareerApplicationPreparation.jsx';
import {
  appendJobEvent, JOB_EVENT_TYPES,
} from '../lib/jobObservability.js';
import { fetchApprovedPublicJobs33_14 } from '../lib/publicJobs33_14.mjs';
import { mergeCommunityOpportunities34_14, upsertPrivateApplication34_14 } from '../lib/communityUnified34_14.mjs';
import { unifyCommunityVisibility34_18 } from '../lib/communityVisibility34_18.mjs';
// NEXO_34_18_UNIFIED_VISIBILITY
import { inferPublicCategory34_15, sortCommunityJobs34_15 } from '../lib/communityFilters34_15.mjs';
import {
  reconcileCommunityCopies34_16,
  removeMissingCommunityCopies34_16,
} from '../lib/communityRefresh34_16.mjs';
// NEXO_34_15_16
import {
  markPreparationTracking34_99,
  trackingEntries34_99,
  trackingId34_99,
} from '../lib/communityTracking34_99.mjs';
import { trackingCards35_00 } from '../lib/trackingView35_00.mjs';
import '../styles/jobPortal.css';
// NEXO_34_14_UNIFIED

export default function Jobs({ navigate }) {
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
  const [storedInterests, setStoredInterests] = useStored('job-interests', {});
  const interests = React.useMemo(
    () => normalizeInterests(storedInterests),
    [storedInterests],
  );
  const [savedOnly, setSavedOnly] = React.useState(false);
  const [, setStoredJobEvents] = useStored('job-observability-local-v1', []);
  const [showObservability, setShowObservability] = React.useState(false);
  const recordJobEvent = (type, job) => setStoredJobEvents((current) => appendJobEvent(current, type, job.id));
  const [storedHiddenJobs, setStoredHiddenJobs] = useStored('job-hidden', {});
  const [myTracking34_99, setMyTracking34_99] = useStored('job-community-tracking-34_99', {});
  const hiddenJobs = React.useMemo(
    () => normalizeHiddenJobs(storedHiddenJobs),
    [storedHiddenJobs],
  );
  const [showHidden, setShowHidden] = React.useState(false);
  const interestCounts = React.useMemo(
    () => interestSummary(jobs, interests),
    [jobs, interests],
  );
  const [storedCustomCategories, setCustomCategories] = useStored('job-categories', []);
  const customCategories = React.useMemo(() => (
    Array.isArray(storedCustomCategories)
      ? storedCustomCategories.filter((item) => typeof item === 'string' && item.trim())
      : []
  ), [storedCustomCategories]);
  const [category, setCategory] = React.useState('Todas');
  const [source, setSource] = React.useState('manual');
  const [space, setSpace] = React.useState('mine');
  const [publicPosts34_14, setPublicPosts34_14] = React.useState([]);
  const [publicLoaded34_14, setPublicLoaded34_14] = React.useState(false);
  const [ownedReload35_01, refreshOwned35_01] = React.useReducer((value) => value + 1, 0);
  const [publicError34_14, setPublicError34_14] = React.useState(false);
  const [publicReload34_14, reloadPublic34_14] = React.useReducer((n) => n + 1, 0);
  const [publicRefreshing34_14, setPublicRefreshing34_14] = React.useState(false);
  React.useEffect(() => {
    let live = true;
    setPublicRefreshing34_14(true);
    fetchApprovedPublicJobs33_14(supabase, { limit: 50 })
      .then((rows) => {
        if (!live) return;
        setPublicPosts34_14(rows);
        setPublicError34_14(false);
        setJobs((current) => removeMissingCommunityCopies34_16(current, rows));
      })
      .catch(() => {
        if (!live) return;
        setPublicError34_14(true);
      })
      .finally(() => {
        if (live) {
          setPublicRefreshing34_14(false);
          setPublicLoaded34_14(true);
        }
      });
    return () => {live = false;};
  }, [publicReload34_14, setJobs, setMyTracking34_99]);
  const setJobsRef35_04_1 = React.useRef(setJobs);
  setJobsRef35_04_1.current = setJobs;
  const authUserRef35_04_1 = React.useRef(undefined);
  React.useEffect(() => {
    let live = true;
    if (!supabase) return undefined;
    fetchOwnedPublications35_01(supabase)
      .then(({ ownerId, posts }) => {
        if (!live) return;
        authUserRef35_04_1.current = ownerId;
        setJobsRef35_04_1.current((current) => {
          const next = reconcileOwnedPublications35_01(current, posts, ownerId);
          const unchanged = next.length === current.length && next.every((job, index) => (
            Object.keys(job).length === Object.keys(current[index]).length
            && Object.keys(job).every((key) => Object.is(job[key], current[index][key]))
          ));
          return unchanged ? current : next;
        });
        return fetchOwnedJobMetrics35_03(supabase).then((metrics) => ({ metrics, posts }));
      })
      .then(({ metrics, posts }) => {
        if (!live) return;
        setJobsRef35_04_1.current((current) => mergeOwnedJobMetrics35_03(current, metrics, posts));
      })
      .catch(() => {
        // Falha transitória: preservar dados locais.
      });

    const { data: { subscription } = {} } = supabase.auth.onAuthStateChange((event, session) => {
      if (!live || (event !== 'SIGNED_IN' && event !== 'SIGNED_OUT')) return;
      const uid = session?.user?.id ?? null;
      if (authUserRef35_04_1.current === uid) return;
      authUserRef35_04_1.current = uid;
      refreshOwned35_01();
    });
    return () => {
      live = false;
      subscription?.unsubscribe();
    };
  }, [ownedReload35_01]);
  const [search, setSearch] = React.useState('');
  const [status, setStatus] = React.useState('Todas');
  const [modality, setModality] = React.useState('Todas');
  const [editor, setEditor] = React.useState(null);
  const [unavailableJob, setUnavailableJob] = React.useState(null);
  const [expanded, setExpanded] = React.useState(null);
  const [maintenanceOpen, setMaintenanceOpen] = React.useState(null);
  const [showAll, setShowAll] = React.useState(false);
  const [showCareerGuide, setShowCareerGuide] = React.useState(false);
  const [recommendedOnly, setRecommendedOnly] = React.useState(false);
  const journey = React.useMemo(
    () => careerJourney(professionalProfile),
    [professionalProfile],
  );
  const portalReady = React.useMemo(
    () => canAccessJobPortal(professionalProfile),
    [professionalProfile],
  );
  const profile = React.useMemo(
    () => normalizeProfessionalProfile(professionalProfile),
    [professionalProfile],
  );
  const shortcut = React.useMemo(() => careerShortcut(professionalProfile), [professionalProfile]);
  const allCommunityJobs34_14 = React.useMemo(() => {
    const classified = publicPosts34_14.map((post) => ({ ...post, category: inferPublicCategory34_15(post) }));
    const asCards = classified.map((post) => ({
      id: 'public:' + post.publicPostId, publicPostId: post.publicPostId,
      publicReadOnly: true, source: 'community', communityVisible: true,
      title: post.title, company: post.company, location: post.location || '',
      description: post.description || '', url: post.applicationUrl || '',
      area: post.area || '',
      category: post.area || post.category || inferPublicCategory34_15(post),
      modality: post.modality || 'Não informado',
      contract: post.contractType || '',
      type: post.contractType || '',
      salary: post.salary || '',
      status: 'Disponível',
      publishedAt: post.publishedAt || null,
    }));
    const reconciled = reconcileCommunityCopies34_16(jobs, asCards);
    const unified = unifyCommunityVisibility34_18(
      reconciled,
      mergeCommunityOpportunities34_14(reconciled, asCards),
      source,
    );
    return sortCommunityJobs34_15(unified);
  }, [jobs, publicPosts34_14, source]);
  const filtered = React.useMemo(
    () => {
      const result = filterJobs(allCommunityJobs34_14, {
        search,
        category,
        source,
        status: space === 'mine' ? status : 'Todas',
      });
      const byModality = space === 'mine' || modality === 'Todas'
        ? result
        : result.filter((job) => (job.modality || job.type || 'Não informado') === modality);
      return rankJobsForProfile(byModality, profile);
    },
    [allCommunityJobs34_14, search, category, source, status, modality, space, profile],
  );
  const recommendations = React.useMemo(
    () => discoverJobs(jobs, profile, preferences, interests),
    [jobs, profile, preferences, interests],
  );
  const displayedJobs = React.useMemo(() => {
    if (space === 'tracking') {
      return trackingCards35_00(
        myTracking34_99,
        [...jobs, ...allCommunityJobs34_14],
        status,
      );
    }
    const visible = filtered.filter((job) => (
      showHidden ? isJobHidden(job, hiddenJobs) : !isJobHidden(job, hiddenJobs)
    ));
    const selected = savedOnly
      ? visible.filter((job) => job.source === 'community' && interests[interestKey(job)]?.saved)
      : visible;
    if (!recommendedOnly || showHidden) return selected;
    const ranks = new Map(
      diversifyRecommendations(recommendations).map((entry, index) => [entry.job, index]),
    );
    return selected.filter((job) => ranks.has(job)).sort((a, b) => ranks.get(a) - ranks.get(b));
  }, [
    filtered, savedOnly, interests, recommendedOnly, recommendations, hiddenJobs, showHidden,
    space, myTracking34_99, status, jobs, allCommunityJobs34_14,
  ]);
  const uniqueDisplayedJobs34_97 = React.useMemo(() => {
    const seen = new Set();
    return displayedJobs.filter((job) => {
      const key = `${job?.source || 'job'}:${String(job?.id ?? '')}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [displayedJobs]);
  const trackedEntries34_99 = React.useMemo(() => {
    return trackingEntries34_99(myTracking34_99);
  }, [myTracking34_99]);
  const hasTrackedJobs = trackedEntries34_99.length > 0;
  const hasExternalJobs = jobs.some((job) => job?.externalFeed && job?.externalKey);
  const pipeline = React.useMemo(
    () => pipelineCounts(
      trackedEntries34_99.map((entry) => ({
        source: 'community',
        publicPostId: entry.id,
        status: entry.stage,
      })),
    ),
    [trackedEntries34_99],
  );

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

  const openNew = (values = null) => {
    setEditor({ mode: 'create', job: values });
    setExpanded(null);
  };

  const openCommunityJobs = () => {
    setSpace('community');
    setSource('community');
    setCategory('Todas');
    setStatus('Todas');
    setModality('Todas');
    setShowAll(false);
    requestAnimationFrame(() => {
      document.getElementById('nexo-opportunities')?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    });
  };

  const changeSpace = (nextSpace) => {
    const nextSource = nextSpace === 'mine' ? 'manual' : 'community';
    setSpace(nextSpace);
    setSource(nextSource);
    setCategory('Todas');
    setStatus('Todas');
    setSearch('');
    setSavedOnly(false);
    setRecommendedOnly(false);
    setShowHidden(false);
    setShowAll(false);
    setExpanded(null);
    setMaintenanceOpen(null);
  };

  // NEXO_34_55_SAVE_SYNC
  const save = async (values) => {
    if (editor?.mode === 'edit') {
      const original = jobs.find((job) => job.id === editor.job.id);
      if (!original) {
        setNotice('Vaga não encontrada. Atualize a página.');
        return;
      }
      try {
        const result = await saveJob34_55({
          original,
          values,
          edit: editJob,
          publish: (edited) => shareWithIdentity34_21(supabase, edited),
        });
        setJobs((current) => safelyReplaceLocalJob34_97(current, result.job));
        recordJobEvent(JOB_EVENT_TYPES.UPDATED, original);
        setNotice(result.message);
        setEditor(null);
        if (result.remote) reloadPublic34_14();
      } catch (cause) {
        setNotice(cause?.message || 'Falha ao salvar edição.');
      }
      return;
    }
    const created = createJob(values);
    setJobs((current) => [created, ...current]);
    recordJobEvent(JOB_EVENT_TYPES.CREATED, created);
    setNotice('Oportunidade cadastrada localmente.');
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

  const remove = async (job) => {
    if (!isManualJob(job)) return;
    // 34.45: removeLocal exclui a cópia local somente após confirmação e retirada remota.
    try {
      const result = await deleteOwnedJob34_31({
        job,
        confirm: async () => window.confirm(
          `Excluir definitivamente "${job.title}"? Se compartilhada, será apagada do Supabase e poderá excluir auditorias e denúncias relacionadas. Essa ação não pode ser desfeita.`,
        ),
        withdraw: async (postId) => {
          await deleteOwnedPublication35_01(supabase, postId, job.id);
          return { removedFromPublicFeed: true };
        },
        removeLocal: async (value) => {
          setJobs((current) => current.filter((item) => item.id !== value.id));
          recordJobEvent(JOB_EVENT_TYPES.REMOVED, value);
        },
      });
      if (!result.ok) {
        if (result.reason === 'unverified_legacy_publication') {
          setNotice('Vaga compartilhada sem vínculo confirmado: verifique o vínculo antes de excluir.');
        } else if (result.reason !== 'cancelled') {
          setNotice('Exclusão bloqueada: publicação não verificada.');
        }
        return;
      }
      if (result.remoteWithdrawn) {
        reloadPublic34_14();
        refreshOwned35_01();
      }
      setExpanded(null);
      setNotice('Vaga excluída.');
    } catch (cause) {
      setNotice(cause?.message || 'Falha ao retirar a publicação. Vaga local preservada.');
    }
  };

  const share = async (job) => {
    const publishing = !job.communityVisible && job.communityPublishState !== 'pending';
    if (!window.confirm(publishing ? `Compartilhar "${job.title}" no mural público?` : `Retirar "${job.title}" do mural público?`)) return;
    try {
      if (publishing) {
        const result = await publishJob34_47(supabase, job);
        const updated = publicTransition34_57(job, result, {
          setVisibility: setCommunityVisibility,
        });
        updateJob(updated, result.visibility === 'published'
          ? 'Vaga publicada no mural.'
          : 'Vaga enviada para análise. Continua salva localmente.');
        recordJobEvent(JOB_EVENT_TYPES.PUBLISHED, job);
      } else {
        await retractJob34_47(supabase, job);
        updateJob(
          withdrawnTransition34_57(job, { setVisibility: setCommunityVisibility }),
          'Anúncio retirado do mural.',
        );
        recordJobEvent(JOB_EVENT_TYPES.UNSHARED, job);
      }
      reloadPublic34_14();
      refreshOwned35_01();
      setExpanded(null);
    } catch (cause) {
      console.error('[NEXO] Falha ao compartilhar vaga', {
        code: cause?.code,
        kind: cause?.kind,
        message: cause?.message,
        name: cause?.name,
      });
      if (cause?.kind === 'daily_limit') {
        setNotice({
          variant: 'warning',
          title: 'Limite de publicações',
          message: cause.message,
        });
      } else if (cause?.kind === 'auth_required') {
        setNotice({
          variant: 'info',
          title: 'Entre na sua conta',
          message: cause.message,
        });
      } else {
        setNotice(cause?.message || 'Não foi possível atualizar a publicação.');
      }
    }
  };

  const archive = async (job) => {
    if (!window.confirm(`Arquivar a vaga "${job.title}"?`)) return;
    try {
      if (job.publicPostId) {
        await archiveJobPublication34_47(supabase, job);
      }
      updateJob({
        ...archiveJob(job),
        communityVisible: false,
        communityPublishState: job.publicPostId ? 'archived' : job.communityPublishState,
      }, 'Vaga arquivada.');
      if (job.publicPostId) reloadPublic34_14();
      setExpanded(null);
    } catch (cause) {
      setNotice(cause?.message || 'Não foi possível arquivar. O anúncio permanece como estava.');
    }
  };

  const reconcileLegacyJob34_29 = async (job) => {
    try {
      const result = await reconcileOwnedJob34_49(supabase, jobs, job, {
        confirm: async () => window.confirm(
          'Vínculo confirmado no Supabase. Associar a vaga local à publicação existente?',
        ),
        persist: async (updated) => setJobs(updated),
      });
      if (result.status === 'linked') {
        setNotice('Publicação antiga vinculada; não foi criada nova vaga.');
        reloadPublic34_14();
      } else if (result.status === 'unverified') {
        setNotice('Não há vínculo único comprovado para esta vaga. Nenhum anúncio foi criado.');
      }
    } catch (cause) {
      setNotice(cause?.message || 'Não foi possível comprovar o vínculo.');
    }
  };

  const reviewPendingWithdrawals34_37 = async () => {
    try {
      const { data, error } = await supabase.auth.getUser();
      if (error || !data?.user?.id) throw new Error('Entre na conta para revisar pendências.');
      const entries = await reviewOwnWithdrawals34_37({
        storage: window.localStorage,
        supabase,
        ownerId: data.user.id,
      });
      const summary = summarizeWithdrawals34_37(entries);
      setNotice(summary.total === 0
        ? 'Nenhuma retirada pendente.'
        : `Retiradas pendentes: ${summary.total}. Arquivamentos a conferir: ${summary.archived}. Revisão manual: ${summary.manual}. Nenhum dado foi excluído.`);
    } catch (error) {
      setNotice(error?.message || 'Não foi possível verificar as pendências.');
    }
  };

  const finalizePendingWithdrawals34_41 = async () => {
    if (!window.confirm('Verificar e concluir somente retiradas já confirmadas e removidas localmente?')) return;
    try {
      const { data, error } = await supabase.auth.getUser();
      if (error || !data?.user?.id) throw new Error('Entre na conta para concluir as pendências.');
      const result = await finalizeOwnWithdrawals34_41({
        storage: window.localStorage,
        supabase,
        ownerId: data.user.id,
      });
      setNotice(`Retiradas concluídas: ${result.completed}. Pendências preservadas: ${result.pending}.`);
    } catch (error) {
      setNotice(error?.message || 'Não foi possível verificar as retiradas.');
    }
  };

  const reviewOwnSync34_61 = async () => {
    try {
      const report = await reviewOwnJobSync34_61({
        supabase,
        storage: window.localStorage,
      });
      setNotice(summarizeJobSyncReview34_65(report).text);
    } catch (error) {
      setNotice(error?.message || 'Falha na verificação de sincronização.');
    }
  };

  const updateJob = (updated, message) => {
    setJobs((current) => upsertPrivateApplication34_14(current, updated));
    setNotice(message);
  };
  const ownedJobs = jobs.filter((job) => isManualJob(job));
  const totalViews = ownedJobs.reduce((total, job) => total + (Number(job.viewsCount) || 0), 0);
  const totalCandidates = ownedJobs.reduce(
    (total, job) => total + (Number(job.candidatesCount) || 0),
    0,
  );
  const hasViewsMetric = ownedJobs.some((job) => Object.hasOwn(job, 'viewsCount'));
  const hasCandidatesMetric = ownedJobs.some((job) => Object.hasOwn(job, 'candidatesCount'));

  return (
    <section className={`nexo-jobs-portal${journey === 'onboarding' ? ' nexo-jobs-first-visit' : ''}`}>
      <header className="nexo-jobs-header">
        <span>CARREIRA</span>
        <div className="nexo-jobs-title-row">
          <h2>Sua jornada profissional</h2>
        </div>
        <p>Construa seu perfil e acesse as ferramentas adequadas ao seu momento profissional.</p>
      </header>
      <JobQuota34_22 />
      <CareerProfileWizard
        profile={professionalProfile}
        onConsentChange={(allowed) => setProfessionalProfile((current) => ({
          ...current,
          compatibilityConsent: allowed,
        }))}
        onSave={(value) => {
          setProfessionalProfile(value);
          setShowCareerGuide(true);
          setNotice({
            title: 'Perfil profissional salvo localmente',
            message: 'Perfil profissional salvo localmente',
          });
        }}
      />
      {shortcut && (
        <button
          type="button"
          className="nexo-career-shortcut"
          onClick={() => navigate?.(shortcut.tab)}
        >
          <span>{shortcut.label}</span>
          <CaretRight size={16} weight="bold" aria-hidden="true" />
        </button>
      )}
      <ProfessionalProfileCloud34_93
        profile={professionalProfile}
        onRestore={setProfessionalProfile}
      />
      {portalReady && (
        <section className={`nexo-job-space nexo-job-space-${space}`} aria-label="Espaço de vagas">
          <div className="nexo-job-space-tabs" role="group" aria-label="Espaço de vagas">
            <button
              type="button"
              aria-pressed={space === 'community'}
              className={space === 'community' ? 'is-active' : ''}
              onClick={() => changeSpace('community')}
            >
              Comunidade
            </button>
            <button
              type="button"
              aria-pressed={space === 'tracking'}
              className={space === 'tracking' ? 'is-active' : ''}
              onClick={() => changeSpace('tracking')}
            >
              Acompanhando ({trackedEntries34_99.length})
            </button>
            <button
              type="button"
              aria-pressed={space === 'mine'}
              className={space === 'mine' ? 'is-active' : ''}
              onClick={() => changeSpace('mine')}
            >
              Minhas vagas
            </button>
          </div>
          <p className="nexo-job-space-context">
            <span aria-hidden="true" />
            {space === 'mine'
              ? 'Vagas que você criou e gerencia'
              : space === 'tracking'
                ? 'Vagas da comunidade que você escolheu acompanhar'
                : 'Vagas anunciadas por outros usuários'}
            {space === 'community' && (
              <button
                type="button"
                className="nexo-job-space-refresh"
                onClick={reloadPublic34_14}
                disabled={publicRefreshing34_14}
              >
                <ArrowsClockwise
                  size={14}
                  weight="bold"
                  className={publicRefreshing34_14 ? 'is-spinning' : ''}
                  aria-hidden="true"
                />
                {publicRefreshing34_14 ? 'Atualizando…' : 'Atualizar oportunidades'}
              </button>
            )}
          </p>
        </section>
      )}
      {portalReady && (
        <JobSearch
          onRegisterJob={openNew}
          onManageGoals={openCommunityJobs}
          search={search}
          onSearchChange={(value) => { setSearch(value); setShowAll(false); }}
          sourceFilters={[]}
          categoryFilters={['Todas', ...JOB_CATEGORIES, ...customCategories]}
          activeSource={source}
          activeCategory={category}
          onSourceFilterChange={() => {}}
          onCategoryFilterChange={(value) => { setCategory(value); setShowAll(false); }}
          showActions={false}
          showSourceFilters={false}
          searchPlaceholder={space === 'mine'
            ? 'Buscar nas suas vagas'
            : space === 'tracking'
              ? 'Buscar nas vagas acompanhadas'
            : 'Buscar cargo, empresa ou cidade'}
        />
      )}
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
          <p className="nexo-journey-objective">{profile.summary || generateCareerSummary(profile)}</p>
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
          <section className="nexo-job-observability" aria-label="Observabilidade local de vagas">
            <div className="nexo-job-observability-head">
              <div>
                <span>RELATÓRIO LOCAL</span>
                <h3>Atividade das vagas</h3>
                <p>Vagas criadas neste dispositivo e métricas disponíveis das publicações autorizadas.</p>
              </div>
              <div className="nexo-job-observability-actions">
                <button type="button" className="nexo-jobs-create-button" onClick={openNew}>
                  <PlusCircle size={15} weight="bold" aria-hidden="true" />
                  Criar vaga
                </button>
                <button
                  type="button"
                  className="nexo-jobs-report-button"
                  aria-expanded={showObservability}
                  onClick={() => setShowObservability((value) => !value)}
                >
                  {showObservability ? 'Ocultar' : 'Ver relatório'}
                </button>
              </div>
            </div>
            {showObservability && (
              <div className="nexo-job-observability-body">
                {/* NEXO_35_02_REPORT: métricas locais; não inferir eventos remotos de logs locais */}
                <div className="nexo-job-observability-grid">
                  {[
                    ['Criadas', ownedJobs.length],
                    ['Vistas', hasViewsMetric ? totalViews : '—'],
                    ['Candidatos em processo', hasCandidatesMetric ? totalCandidates : '—'],
                  ].map(([label, total]) => (
                    <div key={label}><strong>{total}</strong><span>{label}</span></div>
                  ))}
                </div>
                <p className="hint">Visualizações e candidatos em processo aparecem quando a publicação está autorizada e a medição do servidor está disponível.</p>
                <p className="hint">O aplicativo não envia currículos nem confirma candidaturas. Candidatar-se e acompanhar o processo continuam sob responsabilidade do usuário.</p>
              </div>
            )}
          </section>
          <CareerToolsSection
            id="nexo-career-discovery"
            title="Descoberta"
            subtitle={`${recommendations.length} sugestões para seu perfil`}
            icon={Compass}
          >
            <section className="nexo-discovery" aria-label="Descoberta personalizada">
              <div>
                <strong>Para o seu perfil</strong>
                <p>Ajuste essa opção para visualizar vagas com análise de perfil.</p>
              </div>
              <button
                type="button"
                className={`nexo-interest-toggle${recommendedOnly ? ' is-on' : ''}`}
                role="switch"
                aria-checked={recommendedOnly}
                aria-label="Mostrar somente sugestões para o seu perfil"
                disabled={!profile.compatibilityConsent}
                onClick={() => {
                  setRecommendedOnly((current) => !current);
                  setShowAll(false);
                }}
              >
                <span>Ver sugestões</span>
                <span className="nexo-interest-toggle-track" aria-hidden="true">
                  <span />
                </span>
              </button>
            </section>
            <CareerToolsSection
              title="Preferências profissionais"
              subtitle="Modalidade, localização e outros critérios"
              icon={SlidersHorizontal}
              compact
            >
              <JobPreferences
                value={preferences}
                onChange={(next) => {
                  setJobPreferences(next);
                  setNotice({
                    title: 'Preferências salvas localmente',
                    message: 'Preferências salvas localmente',
                  });
                }}
              />
            </CareerToolsSection>
            <CareerToolsSection
              title="Adicionar vaga"
              subtitle="Organize uma oportunidade antes de salvar"
              icon={PlusCircle}
              compact
            >
              <JobTextEntry
                onCreateJob={(values) => {
                  openNew(values);
                  setNotice('Revise os dados extraídos antes de salvar a vaga.');
                }}
              />
              {hasExternalJobs && (
                <ExternalJobFeed jobs={jobs} setJobs={setJobs} onNotice={setNotice} />
              )}
            </CareerToolsSection>
          </CareerToolsSection>
          <CareerToolsSection
            id="nexo-career-organize"
            title="Minha organização"
            subtitle={`${interestCounts.saved} salvas · ${Object.keys(hiddenJobs).length} ocultas`}
            icon={FolderSimple}
            defaultOpen={false}
          >
            <section className="nexo-interest-overview" aria-label="Interesses salvos">
              <div>
                <strong>Meu interesse</strong>
                <p>{interestCounts.saved} vaga(s) salvas · Salvar não envia candidatura.</p>
              </div>
              <button
                type="button"
                className={`nexo-interest-toggle${savedOnly ? ' is-on' : ''}`}
                role="switch"
                aria-checked={savedOnly}
                aria-label="Mostrar somente vagas salvas"
                onClick={() => {
                  setSavedOnly((current) => !current);
                  setShowAll(false);
                }}
              >
                <span>Ver salvas</span>
                <span className="nexo-interest-toggle-track" aria-hidden="true">
                  <span />
                </span>
              </button>
            </section>
            <section className="nexo-discovery-control" aria-label="Controle de oportunidades ocultas">
              <div>
                <strong>Controle de sugestões</strong>
                <p>
                  Oculte oportunidades irrelevantes sem excluir vagas ou alterar candidaturas.
                  Você pode restaurá-las depois.
                </p>
              </div>
              <button
                type="button"
                className={`nexo-interest-toggle${showHidden ? ' is-on' : ''}`}
                role="switch"
                aria-checked={showHidden}
                aria-label="Revisar oportunidades ocultas"
                onClick={() => {
                  setShowHidden((current) => !current);
                  setShowAll(false);
                }}
              >
                <span>Revisar ocultas</span>
                <span className="nexo-interest-toggle-track" aria-hidden="true">
                  <span />
                </span>
              </button>
            </section>
          </CareerToolsSection>
          <section className="nexo-future-feature" aria-label="Feature planejada">
            <span>NOVIDADE PLANEJADA</span>
            <strong>Conexões externas e candidatura automática</strong>
            <p>
              O aplicativo ainda não se conecta a plataformas externas nem envia candidaturas.
              Essa evolução será implementada em uma etapa futura, com controle explícito do usuário.
            </p>
          </section>
          {hasTrackedJobs && (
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
                      setModality('Todas');
                      setSpace('tracking');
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
          )}
          <Modal
            open={Boolean(editor)}
            onClose={() => setEditor(null)}
            variant="drawer"
            closeIcon="caret"
          >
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
            <h3>
              {space === 'mine' ? 'SUAS VAGAS' : space === 'tracking' ? 'ACOMPANHANDO' : 'NA COMUNIDADE'}
              {' '}({uniqueDisplayedJobs34_97.length})
            </h3>
            {space === 'mine' ? (
              <label className="nexo-jobs-status">
                Situação
                <select value={status} onChange={(event) => setStatus(event.target.value)}>
                  <option>Todas</option>
                  {JOB_STATUSES.map((item) => <option key={item}>{item}</option>)}
                  <option>Arquivadas</option>
                </select>
              </label>
            ) : (
              <label className="nexo-jobs-status">
                Modalidade
                <select value={modality} onChange={(event) => setModality(event.target.value)}>
                  <option>Todas</option>
                  {['Remoto', 'Presencial', 'Híbrido'].map((item) => <option key={item}>{item}</option>)}
                </select>
              </label>
            )}
            {uniqueDisplayedJobs34_97.length > 3 && (
              <button
                className="text-action nexo-jobs-toggle-list"
                type="button"
                onClick={() => setShowAll((value) => !value)}
                aria-label={showAll ? 'Ver menos oportunidades' : 'Ver todas as oportunidades'}
                title={showAll ? 'Ver menos' : 'Ver todas'}
              >
                {showAll
                  ? <CaretUp size={18} weight="bold" aria-hidden="true" />
                  : <CaretDown size={18} weight="bold" aria-hidden="true" />}
              </button>
            )}
          </div>
          <div
            className="nexo-jobs-list"
            key={`search-results-${search}`}
            aria-busy={space === 'community' && publicRefreshing34_14}
          >
            {publicError34_14 && (source === 'community' || source === 'Todas') && (
              <p role="alert" className="nexo-jobs-empty">Não foi possível atualizar as vagas públicas. <button type="button" onClick={reloadPublic34_14}>Tentar novamente</button></p>
            )}
            {space === 'community' && !publicLoaded34_14 && publicRefreshing34_14 ? (
              <div className="nexo-jobs-empty" role="status" aria-live="polite">
                Carregando oportunidades…
              </div>
            ) : displayedJobs.length === 0 ? (
              <div className="nexo-jobs-empty">
                {jobs.length === 0
                  ? 'Nenhuma oportunidade salva neste dispositivo.'
                  : showHidden
                    ? 'Nenhuma oportunidade está oculta.'
                  : recommendedOnly
                    ? 'Nenhuma sugestão corresponde aos filtros. Mostre todas as vagas ou atualize o perfil.'
                    : 'Nenhuma oportunidade corresponde aos filtros. Limpe a pesquisa ou escolha Todas.'}
              </div>
            ) : uniqueDisplayedJobs34_97.slice(0, showAll ? undefined : 3).map((job) => (
              <article
                className={`nexo-jobs-item nexo-jobs-item-${space}${job.status === 'Encerrada'
                  ? ' is-completed-opportunity'
                  : ''}`}
                key={job.id}
              >
                <div className="nexo-jobs-item-top">
                  <div>
                    {job.source === 'community' && (
                      <span className="nexo-jobs-card-label">
                        Oportunidade · {job.category || 'Outros'}
                      </span>
                    )}
                    <strong>{job.title}</strong>
                    <p>{job.company} · {job.location || 'Local não informado'}</p>
                  </div>
                  <span className={`nexo-jobs-tag nexo-jobs-status-tag status-${String(job.status || '').toLowerCase().replace(/\s+/g, '-')}`}>
                    {space === 'mine'
                      ? (job.status === 'Encerrada' ? 'Encerrada' : job.status === 'Disponível' ? 'Ativa' : job.status || 'Rascunho')
                      : isManualJob(job) ? 'Sua vaga' : 'Compartilhada'}
                  </span>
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
                  <span className="nexo-jobs-meta-primary">
                    {job.category || 'Outros'} · {job.modality || 'Não informado'}
                  </span>
                  {(job.contract || job.type || job.salary) && (
                    <span>
                      · {[job.contract || job.type, job.salary].filter(Boolean).join(' · ')}
                    </span>
                  )}
                </p>
                {job.trackingUnavailable35_00 && (
                  <p className="hint">
                    Esta vaga não está mais disponível no feed público. Seu acompanhamento foi preservado.
                  </p>
                )}
                {space === 'mine' && (
                  <div className="nexo-jobs-metrics" aria-label="Métricas locais da vaga">
                    <div><strong>{Number(job.candidatesCount) || (Array.isArray(job.applicationEvents) ? job.applicationEvents.length : 0)}</strong><span>candidatos</span></div>
                    <div><strong>{Number(job.viewsCount) || 0}</strong><span>visualizações</span></div>
                  </div>
                )}
                {space === 'mine' && Number(job.pendingWithdrawals) > 0 && (
                  <div className="nexo-jobs-pending">
                    <strong>{job.pendingWithdrawals} retirada(s) pendente(s)</strong>
                    <button type="button" onClick={reviewPendingWithdrawals34_37}>Revisar</button>
                  </div>
                )}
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
                {profile.compatibilityConsent
                  && explainJobRelevance(profile, job, preferences, { jobs, interests }).score > 0 && (
                  <div className="nexo-discovery-reasons" aria-label="Por que esta vaga aparece como sugestão">
                    <strong>Por que pode interessar?</strong>
                    <ul>
                      {explainJobRelevance(profile, job, preferences, { jobs, interests }).reasons.map((reason) => (
                        <li key={reason.type}>{reason.label}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {isCommunityVisible(job) && job.externalFeed && job.url && (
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
                {space === 'community' && isCommunityVisible(job) && (
                  <div className="nexo-jobs-community-footer">
                    <span>Publicada pela comunidade</span>
                    {isManualJob(job) ? (
                      <button type="button" onClick={() => changeSpace('mine')}>Gerenciar em Minhas vagas</button>
                    ) : (
                      <JobReport33_12 job={job} />
                    )}
                  </div>
                )}
                {space === 'mine' && isManualJob(job) && (
                  <div className="nexo-jobs-share-switch">
                    <div>
                      <strong>
                        {job.communityVisible
                          ? 'Compartilhada na comunidade'
                          : job.communityPublishState === 'pending'
                            ? 'Em análise · retirar'
                            : 'Não compartilhada'}
                      </strong>
                      <small>
                        {job.status === 'Encerrada'
                          ? 'Vaga encerrada: não aparece mais na comunidade.'
                          : job.communityVisible
                            ? 'Visível no feed da comunidade'
                            : job.communityPublishState === 'pending'
                              ? 'A publicação aguarda revisão'
                              : 'Só você vê esta vaga'}
                      </small>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={Boolean(job.communityVisible || job.communityPublishState === 'pending')}
                      aria-label={job.communityVisible || job.communityPublishState === 'pending'
                        ? 'Retirar publicação da comunidade'
                        : 'Compartilhar na comunidade'}
                      disabled={job.status === 'Encerrada'}
                      onClick={() => share(job)}
                    >
                      <span aria-hidden="true" />
                    </button>
                  </div>
                )}
                <div className="nexo-jobs-item-actions">
                  {job?.publicPostId && job?.source === 'community' && (
                    <JobConsentMetrics35_05 job={job} />
                  )}
                  <div className="nexo-jobs-primary-actions">
                    <button
                      type="button"
                      onClick={() => {
                        if (expanded !== job.id) recordJobEvent(JOB_EVENT_TYPES.DETAILS, job);
                        setExpanded((id) => (id === job.id ? null : job.id));
                      }}
                      aria-expanded={expanded === job.id}
                    >
                      {expanded === job.id
                        ? <Minus size={15} weight="bold" aria-hidden="true" />
                        : <Plus size={15} weight="bold" aria-hidden="true" />}
                      <span>Detalhes</span>
                    </button>
                    {job.source === 'community' && (
                      <div className="nexo-job-interest" aria-label={`Interesse em ${job.title}`}>
                        <button
                          type="button"
                          className={`mode${interests[interestKey(job)]?.saved ? ' active' : ''}`}
                          aria-pressed={Boolean(interests[interestKey(job)]?.saved)}
                          onClick={() => setStoredInterests((current) => {
                            const normalized = normalizeInterests(current);
                            const saved = Boolean(normalized[interestKey(job)]?.saved);
                            return setJobInterest(current, job, {
                              saved: !saved,
                            });
                          })}
                        >
                          <BookmarkSimple
                            size={18}
                            weight={interests[interestKey(job)]?.saved ? 'fill' : 'regular'}
                            aria-hidden="true"
                          />
                          {interests[interestKey(job)]?.saved
                            ? <b>Salva</b>
                            : <b>Salvar</b>}
                        </button>
                      </div>
                    )}
                    {job.source === 'community' && (
                      <div className="nexo-discovery-hide">
                        <button
                        type="button"
                        onClick={() => setStoredHiddenJobs((current) => (
                          setJobHidden(current, job, !isJobHidden(job, current))
                        ))}
                        >
                        {isJobHidden(job, hiddenJobs)
                          ? 'Restaurar oportunidade'
                          : 'Ocultar • não me interessa'}
                        </button>
                      </div>
                    )}
                    {isCommunityVisible(job)
                      && job.status === 'Encerrada'
                      && Array.isArray(job.applicationEvents)
                      && job.applicationEvents.length > 0
                      && !job.archived && (
                        <button
                        className="nexo-jobs-archive-action"
                        type="button"
                        onClick={() => archive(job)}
                          aria-label="Arquivar vaga encerrada"
                          title="Arquivar vaga encerrada"
                        >
                          Arquivar
                        </button>
                    )}
                    {isManualJob(job) && (
                      <>
                        <button type="button" onClick={() => setEditor({ mode: 'edit', job })}>Editar</button>
                        <button
                          type="button"
                          className="nexo-jobs-maintenance-toggle"
                          aria-expanded={maintenanceOpen === job.id}
                          aria-label="Mais ações"
                          onClick={() => {
                            setExpanded(job.id);
                            setMaintenanceOpen((current) => (
                              current === job.id ? null : job.id
                            ));
                          }}
                        >
                          <DotsThree size={18} weight="bold" aria-hidden="true" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
                {expanded === job.id && (
                  <div className="nexo-jobs-details">
                    {isManualJob(job) && maintenanceOpen === job.id && (
                      <div className="nexo-jobs-advanced-actions" aria-label="Manutenção da vaga">
                        <span>MANUTENÇÃO DA VAGA</span>
                        {!job.publicPostId && job.source !== 'community' && (
                          <button type="button" onClick={() => reconcileLegacyJob34_29(job)}>
                            Verificar vínculo antigo
                          </button>
                        )}
                        <button type="button" onClick={reviewPendingWithdrawals34_37}>
                          Revisar retiradas pendentes
                        </button>
                        <button type="button" onClick={reviewOwnSync34_61}>
                          Verificar sincronização
                        </button>
                        <button type="button" onClick={finalizePendingWithdrawals34_41}>
                          Concluir retiradas verificadas
                        </button>
                      </div>
                    )}
                    <p><b>Situação:</b> {job.status || 'Não definida'}</p>
                    {job.description && <p>{job.description}</p>}
                    {job.notes && <p><b>Notas:</b> {job.notes}</p>}
                    {job.url && (
                      <a
                        href={job.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => recordJobEvent(JOB_EVENT_TYPES.EXTERNAL, job)}
                      >
                        Abrir anúncio original ↗
                      </a>
                    )}
                    {isTrackableJob(job) && (
                      <JobCompatibility
                        profile={professionalProfile}
                        job={job}
                      />
                    )}
                    {isTrackableJob(job) && myTracking34_99[trackingId34_99(job)] && (
                      <CareerApplicationPreparation
                        job={job}
                        professionalProfile={professionalProfile}
                        showRequirements={false}
                        onChange={(updated) => {
                          updateJob(updated, {
                            title: 'Preparação salva localmente',
                            message: 'Preparação salva localmente',
                          });
                          setMyTracking34_99((current) => markPreparationTracking34_99(current, updated));
                        }}
                        onRemove={(updated) => updateJob(updated, {
                          title: 'Preparação removida',
                          message: 'Preparação removida localmente',
                        })}
                      />
                    )}
                    {(job.source === 'community' || space === 'tracking')
                      && trackingId34_99(job) && (
                      <CommunityTracking34_99
                        job={job}
                        tracking={myTracking34_99}
                        onChange={setMyTracking34_99}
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
          <p className="hint">Vagas adicionadas ficam salvas neste dispositivo e entram no backup JSON. Nenhuma candidatura é enviada.</p>
        </>
      )}
    </section>
  );
}
