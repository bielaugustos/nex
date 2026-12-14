/**
 * NexAssistant.jsx
 * Drawer de ajuda com artigos, categorias e pesquisa local.
 *
 * Uso:
 *   import NexAssistant from './NexAssistant'
 *   <NexAssistant />
 *
 * Dependências:
 *   ./helpKnowledge  (ou ../lib/helpKnowledge – ajuste o caminho)
 *   ./NexAssistant.css
 */

import React, { useEffect, useState } from 'react';
import {
  CaretLeft,
  ArrowsClockwise,
  Cards,
  ChartLineUp,
  Briefcase,
  CaretDown,
  CaretRight,
  Database,
  Export,
  Gear,
  LinkSimple,
  Lightbulb,
  Question,
  Trash,
  X,
} from '@phosphor-icons/react';
import { GlassFocusIcon, GlassRulesIcon, GlassNotesIcon } from './BottomNav.jsx';
import { supabase } from '../lib/supabaseClient.js';
import { useStored } from '../hooks/useStored.js';
import { HAPTICS_KEY } from '../lib/haptics.js';
import Toggle from './Toggle.jsx';
import {
  CATEGORY_LABELS,
  HELP_DOCS,
  searchDocs,
  getByCategory,
} from '../lib/helpKnowledge.js';
import '../styles/nexAssistant.css';

const PersonalAnalyticsPanel = React.lazy(() => import('./PersonalAnalyticsPanel.jsx'));
const DataManagement = React.lazy(() => import('./DataManagement.jsx'));
const NexoAccount = React.lazy(() => import('./NexoAccount.jsx'));
const NexoNativeSettings = React.lazy(() => import('./NexoNativeSettings.jsx'));

// ─── Types ───────────────────────────────────────────────────────────────────

const CATEGORY_ICON_COMPONENTS = {
  focos: GlassFocusIcon,
  ciclos: ArrowsClockwise,
  regras: GlassRulesIcon,
  carreira: ChartLineUp,
  notas: GlassNotesIcon,
  vagas: Briefcase,
  links: LinkSimple,
  flashcards: Cards,
  config: Database,
  geral: Lightbulb,
};

function CategoryIcon({ category, ...props }) {
  const Icon = CATEGORY_ICON_COMPONENTS[category] || Lightbulb;
  const customIcon = category === 'focos' || category === 'regras' || category === 'notas';
  return <Icon {...props} {...(customIcon ? { idPrefix: 'nxa' } : {})} aria-hidden="true" />;
}

const HELP_CATEGORIES = [
  { id: 'focos', label: 'focos' },
  { id: 'ciclos', label: 'ciclos' },
  { id: 'regras', label: 'regras' },
  { id: 'flashcards', label: 'flashcards' },
  { id: 'vagas', label: 'vagas' },
  { id: 'notas', label: 'notas' },
  { id: 'links', label: 'links' },
  { id: 'carreira', label: 'carreira' },
  { id: 'config', label: 'dados' },
];

const QUICK_START = [
  { id: 'foco-iniciar', label: 'iniciar um foco', sub: 'tab foco → começar', category: 'focos' },
  { id: 'ciclos-gerenciar', label: 'criar e alterar ciclos', sub: 'blocos repetíveis de sessão', category: 'ciclos' },
  { id: 'regras-criar-editar', label: 'criar e editar regras', sub: 'condições para suas sessões', category: 'regras' },
  { id: 'flashcards-estudar', label: 'criar e estudar flashcards', sub: 'revise na tab regras', category: 'flashcards' },
];

// ─── DocCard ─────────────────────────────────────────────────────────────────

function DocCard({ doc, onClick }) {
  return (
    <button
      className="nxa-doc-card"
      onClick={() => onClick(doc)}
      aria-label={doc.title}
    >
      <span className="nxa-doc-card__icon" aria-hidden="true">
        <CategoryIcon category={doc.category} size={20} weight="bold" />
      </span>
      <div className="nxa-doc-card__body">
        <span className="nxa-doc-card__title">{doc.title}</span>
        <span className="nxa-doc-card__summary">{doc.answer[0]}</span>
      </div>
      <CaretRight className="nxa-doc-card__arrow" size={18} weight="bold" aria-hidden="true" />
    </button>
  );
}

// ─── DocDetail ───────────────────────────────────────────────────────────────

function DocDetail({ doc }) {
  return (
    <div className="nxa-detail" role="article">
      <div className="nxa-detail__header">
        <span className="nxa-detail__big-icon" aria-hidden="true">
          <CategoryIcon category={doc.category} size={32} weight="bold" />
        </span>
        <div className="nxa-detail__meta">
          <span className="nxa-detail__cat-label">
            {CATEGORY_LABELS[doc.category]}
          </span>
          <span className="nxa-detail__step-count">
            {doc.answer.length} {doc.answer.length === 1 ? 'orientação' : 'orientações'}
          </span>
        </div>
      </div>

      <ol className="nxa-detail__content" aria-label="Etapas do artigo">
        {doc.answer.map((paragraph, index) => (
          <li className="nxa-detail__step" key={`${doc.id}-${index}`}>
            <span className="nxa-detail__step-number" aria-hidden="true">{index + 1}</span>
            <p>{paragraph}</p>
          </li>
        ))}
      </ol>

      {doc.sources.length > 0 && (
        <div className="nxa-detail__steps">
          <h3 className="nxa-detail__steps-heading">Referência no código</h3>
          <ol className="nxa-detail__steps-list">
            {doc.sources.map((source) => (
              <li key={source.id}>
                <strong className="nxa-detail__source-file">{source.file}</strong>
                <span className="nxa-detail__source-section">§ {source.section}</span>
                <span className="nxa-detail__source-excerpt">{source.excerpt}</span>
              </li>
            ))}
          </ol>
        </div>
      )}

      {doc.tip && (
        <div className="nxa-detail__tip" role="note">
          <Lightbulb className="nxa-detail__tip-icon" size={16} weight="fill" aria-hidden="true" />
          <span>{doc.tip}</span>
        </div>
      )}

      {doc.keywords.length > 0 && (
        <div className="nxa-detail__tags" aria-label="Tags">
          {doc.keywords.map((tag) => (
            <span key={tag} className="nxa-detail__tag">#{tag}</span>
          ))}
        </div>
      )}
    </div>
  );
}

function HelpHome({ onSelect, onCategory }) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('tudo');
  const searchResults = query.trim().length >= 2 ? searchDocs(query) : null;
  const quickDocs = QUICK_START
    .map((item) => ({ ...item, doc: HELP_DOCS.find((doc) => doc.id === item.id) }))
    .filter((item) => item.doc && (filter === 'tudo' || item.category === filter));
  const filteredDocs = filter === 'tudo' ? HELP_DOCS : getByCategory(filter);
  const articles = searchResults
    ? searchResults.filter((doc) => filter === 'tudo' || doc.category === filter)
    : filter === 'tudo' ? null : filteredDocs;

  return (
    <div className="nxa-help-panel">
      <div className="nxa-help-controls">
        <div className="nxa-search-bar" role="search">
          <input
            className="nxa-search-bar__input"
            type="search"
            placeholder="buscar..."
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            autoComplete="off"
            spellCheck={false}
            aria-label="Buscar na documentação"
          />
          {query && (
            <button
              className="nxa-search-bar__clear"
              type="button"
              onClick={() => setQuery('')}
              aria-label="Limpar busca"
            >
              <X size={14} weight="bold" aria-hidden="true" />
            </button>
          )}
        </div>
        <div className="nxa-filter-pills" role="group" aria-label="Filtrar categorias">
          {[{ id: 'tudo', label: 'tudo' }, ...HELP_CATEGORIES].map((category) => (
            <button
              key={category.id}
              type="button"
              className={`nxa-filter-pill${filter === category.id ? ' is-active' : ''}`}
              aria-pressed={filter === category.id}
              onClick={() => setFilter(category.id)}
            >
              {category.label}
            </button>
          ))}
        </div>
      </div>

      <div className="nxa-help-body">
        {articles ? (
          <section className="nxa-section">
            <h2 className="nxa-section__label">
              {searchResults ? 'resultados' : filter === 'config' ? 'dados' : filter}
            </h2>
            {articles.length > 0 ? (
              <div className="nxa-doc-list">
                {articles.map((doc) => <DocCard key={doc.id} doc={doc} onClick={onSelect} />)}
              </div>
            ) : (
              <p className="nxa-empty-msg">nenhum artigo encontrado.</p>
            )}
          </section>
        ) : (
          <section className="nxa-section">
            <h2 className="nxa-section__label">início rápido</h2>
            <div className="nxa-quick-list">
              {quickDocs.map(({ id, label, sub, category, doc }) => (
                <button
                  key={id}
                  type="button"
                  className="nxa-quick-row"
                  onClick={() => onSelect(doc)}
                >
                  <span className={`nxa-quick-icon is-${category}`} aria-hidden="true">
                    <CategoryIcon category={category} size={19} weight="fill" />
                  </span>
                  <span className="nxa-quick-text">
                    <span className="nxa-quick-title">{label}</span>
                    <span className="nxa-quick-sub">{sub}</span>
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}

        <section className="nxa-section">
          <h2 className="nxa-section__label">categorias</h2>
          <div className="nxa-cat-grid">
            {HELP_CATEGORIES.map(({ id, label }) => (
              <button key={id} type="button" className="nxa-cat-btn" onClick={() => onCategory(id)}>
                <span className={`nxa-cat-icon is-${id}`} aria-hidden="true">
                  <CategoryIcon category={id} size={19} weight="fill" />
                </span>
                <span className="nxa-cat-btn__label">{label}</span>
                <span className="nxa-cat-btn__count">
                  {getByCategory(id).length} artigos
                </span>
              </button>
            ))}
          </div>
        </section>

        <section className="nxa-section">
          <h2 className="nxa-section__label">dados e privacidade</h2>
          {getByCategory('config').map((doc) => (
            <button
              key={doc.id}
              type="button"
              className="nxa-quick-row"
              onClick={() => onSelect(doc)}
            >
              <span className={`nxa-quick-icon ${doc.id.includes('remover') ? 'is-danger' : 'is-data'}`} aria-hidden="true">
                {doc.id.includes('remover')
                  ? <Trash size={18} weight="fill" />
                  : <Export size={18} weight="fill" />}
              </span>
              <span className="nxa-quick-text">
                <span className={`nxa-quick-title${doc.id.includes('remover') ? ' is-danger' : ''}`}>
                  {doc.id.includes('remover') ? 'remover dados locais' : 'exportar e importar dados'}
                </span>
                <span className="nxa-quick-sub">
                  {doc.id.includes('remover') ? 'exporte antes de limpar' : 'ajustes → gerenciamento'}
                </span>
              </span>
              <CaretRight size={14} aria-hidden="true" />
            </button>
          ))}
        </section>

      </div>
    </div>
  );
}

const APP_VERSION = __APP_VERSION__;

function SettingsRow({ label, description, value, control, preserveCase }) {
  return (
    <div className="nxa-settings-row">
      <div className="nxa-settings-row-copy">
        <strong className={preserveCase ? 'preserve-case' : ''}>{label}</strong>
        {description && <span>{description}</span>}
      </div>
      {value && <span className="nxa-settings-row-value">{value}</span>}
      {control}
    </div>
  );
}

function PreferencesSection() {
  const [haptics, setHaptics] = useStored(HAPTICS_KEY, { enabled: true });
  const enabled = haptics?.enabled !== false;

  return (
    <section className="nxa-settings-section">
      <h2 className="nxa-settings-section-title">preferências</h2>
      <div className="nxa-settings-list">
        <SettingsRow
          label="vibração"
          description="feedback háptico em ações do app"
          control={(
            <Toggle
              label="vibração"
              checked={enabled}
              onChange={(event) => setHaptics({ enabled: event.target.checked })}
            />
          )}
        />
      </div>
    </section>
  );
}

function PasswordSection() {
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');

  function close() {
    setOpen(false);
    setPassword('');
    setConfirmation('');
  }

  async function submit(event) {
    event.preventDefault();
    if (!supabase || saving) return;
    if (password.length < 8) {
      setNotice('A senha precisa ter pelo menos 8 caracteres.');
      return;
    }
    if (password !== confirmation) {
      setNotice('As senhas não coincidem.');
      return;
    }

    setSaving(true);
    setNotice('');
    try {
      const { data: identity, error: identityError } = await supabase.auth.getUser();
      if (identityError) throw identityError;
      if (!identity?.user) throw new Error('Entre em uma conta para alterar a senha.');

      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;

      const { data: verified, error: verifyError } = await supabase.auth.getUser();
      if (verifyError) throw verifyError;
      if (!verified?.user || verified.user.id !== identity.user.id) {
        throw new Error('A conta mudou durante a atualização. Verifique novamente.');
      }
      close();
      setNotice('Senha alterada.');
    } catch (error) {
      setNotice(`Não foi possível alterar a senha: ${error.message}`);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="nxa-settings-section">
      <h2 className="nxa-settings-section-title">conta</h2>
      <div className="nxa-settings-list">
        <SettingsRow
          label="alterar senha"
          description={supabase ? 'mínimo de 8 caracteres' : 'disponível ao conectar uma conta'}
          control={!open && (
            <button
              type="button"
              className="nxa-btn"
              onClick={() => { setNotice(''); setOpen(true); }}
              disabled={!supabase}
            >
              <span>alterar</span>
            </button>
          )}
        />
        {open && (
          <form className="nxa-settings-profile-form nxa-settings-password" onSubmit={submit}>
            <label className="nxa-settings-profile-field">
              Nova senha
              <input
                type="password"
                autoComplete="new-password"
                minLength={8}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
            </label>
            <label className="nxa-settings-profile-field">
              Confirmar senha
              <input
                type="password"
                autoComplete="new-password"
                minLength={8}
                value={confirmation}
                onChange={(event) => setConfirmation(event.target.value)}
                required
              />
            </label>
            <div className="nxa-settings-profile-actions">
              <button type="submit" className="nxa-btn is-primary" disabled={saving}>
                <span>{saving ? 'salvando...' : 'salvar'}</span>
              </button>
              <button type="button" className="nxa-btn" onClick={close} disabled={saving}>
                <span>cancelar</span>
              </button>
            </div>
          </form>
        )}
      </div>
      {notice && <p className="nxa-settings-profile-notice" role="status">{notice}</p>}
    </section>
  );
}

function AboutSection() {
  const [active, setActive] = useState(false);

  return (
    <section className="nxa-settings-section">
      <h2 className="nxa-settings-section-title">sobre</h2>
      <button
        type="button"
        className={`nxa-about-card${active ? ' is-active' : ''}`}
        aria-pressed={active}
        onClick={() => setActive((value) => !value)}
      >
        <span className="nxa-about-nav-icon" aria-hidden="true">
          <img src="/logo.svg" alt="" />
        </span>
        <span className="nxa-about-copy">
          <strong>nexo</strong>
          <span>foco, clareza e movimento.</span>
        </span>
        <span className="nxa-about-version">
          <small>versão</small>
          {APP_VERSION}
        </span>
      </button>
    </section>
  );
}

function getAccountName(user) {
  const metadata = user?.user_metadata;
  const fullName = typeof metadata?.full_name === 'string' ? metadata.full_name.trim() : '';
  const name = typeof metadata?.name === 'string' ? metadata.name.trim() : '';
  return fullName || name || user?.email?.split('@')[0] || 'visitante';
}

function TabAjustes({ onOpenAnalytics }) {
  const [profileUser, setProfileUser] = useState(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileEditing, setProfileEditing] = useState(false);
  const [profileName, setProfileName] = useState('');
  const [profileEmail, setProfileEmail] = useState('');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileNotice, setProfileNotice] = useState('');

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      if (!supabase) {
        setProfileLoading(false);
        setProfileNotice('Entre em uma conta para editar nome e e-mail.');
        return;
      }

      try {
        const { data, error } = await supabase.auth.getUser();
        if (error) throw error;
        if (!active) return;

        const user = data?.user ?? null;
        setProfileUser(user);
        setProfileName(user ? getAccountName(user) : '');
        setProfileEmail(user?.email ?? '');
        setProfileNotice(user ? '' : 'Entre em uma conta para editar nome e e-mail.');
      } catch (error) {
        if (active) {
          setProfileNotice('Parece que você ainda não entrou na sua conta. Entre para carregar seu perfil.');
        }
      } finally {
        if (active) setProfileLoading(false);
      }
    }

    void loadProfile();
    return () => { active = false; };
  }, []);

  function startProfileEdit() {
    if (!profileUser || profileLoading || profileSaving) return;
    setProfileName(getAccountName(profileUser));
    setProfileEmail(profileUser.email ?? '');
    setProfileNotice('');
    setProfileEditing(true);
  }

  function cancelProfileEdit() {
    setProfileName(getAccountName(profileUser));
    setProfileEmail(profileUser?.email ?? '');
    setProfileNotice('');
    setProfileEditing(false);
  }

  async function saveProfile(event) {
    event.preventDefault();
    if (!supabase || !profileUser || profileSaving) return;

    const nextName = profileName.trim();
    const nextEmail = profileEmail.trim();
    if (!nextName || !nextEmail) {
      setProfileNotice('Informe seu nome e um e-mail válido.');
      return;
    }

    setProfileSaving(true);
    setProfileNotice('');
    try {
      const { data: identity, error: identityError } = await supabase.auth.getUser();
      if (identityError) throw identityError;
      if (!identity?.user || identity.user.id !== profileUser.id) {
        throw new Error('A conta mudou. Reabra os ajustes e tente novamente.');
      }

      const emailChanged = nextEmail.toLowerCase() !== (identity.user.email ?? '').toLowerCase();
      const attributes = {
        data: {
          ...(identity.user.user_metadata ?? {}),
          full_name: nextName,
        },
      };
      if (emailChanged) attributes.email = nextEmail;

      const { error: updateError } = await supabase.auth.updateUser(attributes);
      if (updateError) throw updateError;

      const { data: verified, error: verifyError } = await supabase.auth.getUser();
      if (verifyError) throw verifyError;
      if (!verified?.user || verified.user.id !== profileUser.id) {
        throw new Error('A conta mudou durante a atualização. Verifique o perfil novamente.');
      }

      setProfileUser(verified.user);
      setProfileName(getAccountName(verified.user));
      setProfileEmail(verified.user.email ?? '');
      setProfileEditing(false);
      setProfileNotice(
        emailChanged
          ? 'Enviamos uma confirmação para o novo e-mail. O endereço muda após a confirmação.'
          : 'Nome atualizado.',
      );
    } catch (error) {
      setProfileNotice(`Não foi possível atualizar o perfil: ${error.message}`);
    } finally {
      setProfileSaving(false);
    }
  }

  const displayedName = profileLoading ? 'carregando perfil' : getAccountName(profileUser);
  const displayedEmail = profileUser?.email
    || (profileLoading ? 'verificando conta' : 'conta não conectada');

  return (
    <div className="nxa-content">
      <div className="nxa-settings-panel">
        <section className="nxa-settings-profile" aria-label="Perfil">
          <span className="nxa-settings-avatar" aria-hidden="true">
            {displayedName.charAt(0).toUpperCase()}
          </span>
          {profileEditing ? (
            <form className="nxa-settings-profile-form" onSubmit={saveProfile}>
              <label className="nxa-settings-profile-field">
                Nome
                <input
                  type="text"
                  autoComplete="name"
                  value={profileName}
                  onChange={(event) => setProfileName(event.target.value)}
                  required
                />
              </label>
              <label className="nxa-settings-profile-field">
                E-mail
                <input
                  type="email"
                  autoComplete="email"
                  value={profileEmail}
                  onChange={(event) => setProfileEmail(event.target.value)}
                  required
                />
              </label>
              <div className="nxa-settings-profile-actions">
                <button type="submit" className="nxa-btn is-primary" disabled={profileSaving}>
                  <span>{profileSaving ? 'salvando...' : 'salvar'}</span>
                </button>
                <button
                  type="button"
                  className="nxa-btn"
                  onClick={cancelProfileEdit}
                  disabled={profileSaving}
                >
                  cancelar
                </button>
              </div>
            </form>
          ) : (
            <>
              <div className="nxa-settings-profile-copy">
                <strong>{displayedName}</strong>
                <span>{displayedEmail}</span>
              </div>
              <button
                type="button"
                className="nxa-btn"
                onClick={startProfileEdit}
                disabled={!profileUser || profileLoading || profileSaving}
              >
                editar
              </button>
            </>
          )}
        </section>
        {profileNotice && (
          <p className="nxa-settings-profile-notice" role="status">{profileNotice}</p>
        )}
        <PreferencesSection />
        <PasswordSection />
        <div className="nxa-settings-integrations">
          <React.Suspense fallback={<p className="nxa-settings-loading" role="status">carregando ajustes...</p>}>
            <NexoAccount />
            <NexoNativeSettings />
            <DataManagement onOpenAnalytics={onOpenAnalytics} />
          </React.Suspense>
        </div>
        <AboutSection />
      </div>
    </div>
  );
}

// ─── NexAssistant (main) ──────────────────────────────────────────────────────

export function NexAssistant({ onClose, analyticsOpen = false, onAnalyticsChange }) {
  const [activeTab, setActiveTab] = useState('ajuda');
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [activeCategory, setActiveCategory] = useState(null);
  const [accountName, setAccountName] = useState('visitante');

  useEffect(() => {
    let active = true;

    async function loadAccountName() {
      if (!supabase) return;
      try {
        const { data, error } = await supabase.auth.getUser();
        if (error) throw error;
        if (active) setAccountName(getAccountName(data?.user));
      } catch {
        if (active) setAccountName('visitante');
      }
    }

    void loadAccountName();
    return () => { active = false; };
  }, []);

  function handleSelectDoc(doc) {
    setSelectedDoc(doc);
    setActiveCategory(null);
  }

  function handleBack() {
    setSelectedDoc(null);
    setActiveCategory(null);
  }

  function handleTabChange(id) {
    onAnalyticsChange?.(false);
    setActiveTab(id);
    setSelectedDoc(null);
    setActiveCategory(null);
  }

  const category = HELP_CATEGORIES.find((item) => item.id === activeCategory);

  return (
    <div className="nxa-root">
      <header className="nxa-brand-header">
        <div className="nxa-brand-copy">
          <h1>{accountName}</h1>
        </div>
        {onClose && (
          <button type="button" className="nxa-close" onClick={onClose} aria-label="Fechar ajuda">
            <CaretDown size={15} aria-hidden="true" />
          </button>
        )}
      </header>
      <nav className="nxa-top-tabs" role="tablist" aria-label="Ajuda e ajustes">
        {[
          { id: 'ajuda', label: 'ajuda', icon: Question },
          { id: 'ajustes', label: 'ajustes', icon: Gear },
        ].map((tab) => (
          <button
            type="button"
            key={tab.id}
            role="tab"
            id={`nxa-tab-${tab.id}`}
            aria-controls="nxa-assistant-panel"
            aria-selected={activeTab === tab.id}
            className={`nxa-top-tab${activeTab === tab.id ? ' is-active' : ''}`}
            onClick={() => handleTabChange(tab.id)}
          >
            <tab.icon size={14} weight="bold" aria-hidden="true" />
            <span>{tab.label}</span>
          </button>
        ))}
      </nav>

      <div
        id="nxa-assistant-panel"
        className="nxa-panel"
        role="tabpanel"
        aria-labelledby={`nxa-tab-${activeTab}`}
      >
        {analyticsOpen ? (
          <React.Suspense fallback={<p role="status">carregando análise...</p>}><PersonalAnalyticsPanel /></React.Suspense>
        ) : selectedDoc ? (
          <>
            <header className="nxa-screen-header">
              <button type="button" className="nxa-icon-btn" onClick={handleBack} aria-label="Voltar">
                <CaretLeft size={16} weight="bold" aria-hidden="true" />
              </button>
              <span>{selectedDoc.title}</span>
            </header>
            <div className="nxa-content">
              <DocDetail doc={selectedDoc} />
            </div>
          </>
        ) : activeCategory ? (
          <>
            <header className="nxa-screen-header">
              <button type="button" className="nxa-icon-btn" onClick={handleBack} aria-label="Voltar">
                <CaretLeft size={16} weight="bold" aria-hidden="true" />
              </button>
              <span className="nxa-screen-header__category">{category?.label || 'categoria'}</span>
            </header>
            <div className="nxa-content">
              <div className="nxa-doc-list">
                {getByCategory(activeCategory).map((doc) => (
                  <DocCard key={doc.id} doc={doc} onClick={handleSelectDoc} />
                ))}
              </div>
            </div>
          </>
        ) : activeTab === 'ajustes' ? (
          <TabAjustes onOpenAnalytics={() => onAnalyticsChange?.(true)} />
        ) : (
          <HelpHome
            onSelect={handleSelectDoc}
            onCategory={setActiveCategory}
          />
        )}
      </div>
    </div>
  );
}

export default NexAssistant;
