import React from 'react';
import { supabase } from '../../lib/supabaseClient.js';
import {
  archivePost33_17,
  createDraft33_16,
  editPost33_17,
  listMine33_17,
  publishApproved33_17,
  validatePost33_16,
} from '../../lib/ownedPublicJobs33_16_17.mjs';
import {
  FILTERS_33_18,
  LABELS_33_18,
  canArchive33_18,
  canPublish33_18,
  countStatuses33_18,
  filterJobs33_18,
  status33_18,
} from '../../lib/jobPresentation33_18.mjs';

const EMPTY = {
  title: '',
  company_name: '',
  location_label: '',
  area: '',
  modality: '',
  contract_type: '',
  salary: '',
  description: '',
  application_url: '',
};

const FIELD_LABELS = {
  title: 'Título da vaga',
  company_name: 'Empresa',
  location_label: 'Localização (opcional)',
  area: 'Área (opcional)',
  modality: 'Modalidade (opcional)',
  contract_type: 'Modelo de contrato (opcional)',
  salary: 'Valor salarial (opcional)',
  application_url: 'Link HTTPS (opcional)',
};

const LIMITS = {
  title: 120,
  company_name: 120,
  location_label: 120,
  area: 80,
  modality: 80,
  contract_type: 80,
  salary: 80,
  application_url: 1000,
};

function formFromRow(row) {
  return {
    title: row.title || '',
    company_name: row.company_name || '',
    location_label: row.location_label || '',
    area: row.area || '',
    modality: row.modality || '',
    contract_type: row.contract_type || '',
    salary: row.salary || '',
    description: row.description || '',
    application_url: row.application_url || '',
  };
}

export default function OwnedPublicJobs33_18() {
  const [form, setForm] = React.useState(EMPTY);
  const [items, setItems] = React.useState([]);
  const [editing, setEditing] = React.useState(null);
  const [filter, setFilter] = React.useState('all');
  const [query, setQuery] = React.useState('');
  const [message, setMessage] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [loading, setLoading] = React.useState(false);

  const refresh = React.useCallback(async () => {
    if (!supabase) {
      setItems([]);
      setMessage('Configure o Supabase para gerenciar anúncios públicos.');
      return;
    }
    setLoading(true);
    try {
      setItems(await listMine33_17(supabase));
    } catch (error) {
      setItems([]);
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    if (!supabase) return undefined;
    let alive = true;
    const load = async () => {
      try {
        const rows = await listMine33_17(supabase);
        if (alive) setItems(rows);
      } catch {
        if (alive) setItems([]);
      }
    };
    load();
    const { data: listener } = supabase.auth.onAuthStateChange(() => {
      if (!alive) return;
      setItems([]);
      setEditing(null);
      setForm(EMPTY);
      load();
    });
    return () => {
      alive = false;
      listener?.subscription?.unsubscribe();
    };
  }, []);

  const save = async (event) => {
    event.preventDefault();
    const validation = validatePost33_16(form);
    if (!validation.valid) {
      setMessage(validation.errors.join(' '));
      return;
    }
    if (editing && !window.confirm('Editar o anúncio reinicia a revisão. Continuar?')) return;
    setBusy(true);
    setMessage('');
    try {
      if (editing) {
        await editPost33_17(supabase, editing, form);
        setMessage('Alteração salva; aguarde nova revisão.');
      } else {
        await createDraft33_16(supabase, form);
        setMessage('Rascunho enviado para revisão.');
      }
      setForm(EMPTY);
      setEditing(null);
      await refresh();
    } catch (error) {
      setMessage(error.message || 'Não foi possível salvar.');
    } finally {
      setBusy(false);
    }
  };

  const act = async (row, action) => {
    if (!window.confirm(action === 'archive' ? 'Arquivar anúncio?' : 'Publicar anúncio aprovado?')) {
      return;
    }
    setBusy(true);
    setMessage('');
    try {
      if (action === 'archive') await archivePost33_17(supabase, row.id);
      else await publishApproved33_17(supabase, row.id);
      setMessage('Anúncio atualizado.');
      await refresh();
    } catch (error) {
      setMessage(error.message || 'Não foi possível atualizar.');
    } finally {
      setBusy(false);
    }
  };

  const visible = filterJobs33_18(items, filter, query);
  const totals = countStatuses33_18(items);

  return (
    <section aria-label="Meus anúncios públicos" style={{ margin: '24px 0' }}>
      <h3>Meus anúncios</h3>
      <p>
        Crie rascunhos, acompanhe a análise e publique somente após aprovação.
        Seus dados privados de candidaturas permanecem separados.
      </p>
      <form onSubmit={save} style={{ display: 'grid', gap: 10, maxWidth: 560 }}>
        {Object.keys(FIELD_LABELS).map((key) => (
          <label key={key}>
            {FIELD_LABELS[key]}
            <input
              value={form[key]}
              maxLength={LIMITS[key]}
              onChange={(event) => setForm((current) => ({
                ...current,
                [key]: event.target.value,
              }))}
              style={{ display: 'block', width: '100%' }}
            />
          </label>
        ))}
        <label>
          Descrição
          <textarea
            value={form.description}
            maxLength={5000}
            rows={5}
            style={{ display: 'block', width: '100%' }}
            onChange={(event) => setForm((current) => ({
              ...current,
              description: event.target.value,
            }))}
          />
        </label>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="submit" disabled={busy}>
            {editing ? 'Salvar edição' : 'Criar rascunho'}
          </button>
          {editing && (
            <button type="button" onClick={() => {
              setEditing(null);
              setForm(EMPTY);
            }}>
              Cancelar
            </button>
          )}
        </div>
      </form>
      <div role="status" aria-live="polite">{message}</div>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'end', margin: '16px 0' }}>
        <label>
          Estado
          <select
            aria-label="Filtrar anúncios por estado"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
          >
            {FILTERS_33_18.map((key) => (
              <option key={key} value={key}>
                {key === 'all' ? 'Todos' : LABELS_33_18[key]} ({totals[key]})
              </option>
            ))}
          </select>
        </label>
        <label>
          Buscar
          <input
            aria-label="Buscar anúncios"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Título, empresa ou local"
          />
        </label>
        <button type="button" disabled={loading || busy} onClick={refresh}>
          {loading ? 'Atualizando...' : 'Atualizar'}
        </button>
      </div>
      <p role="status">{visible.length} de {items.length} anúncio(s) exibido(s).</p>
      {visible.length === 0 && <p>Nenhum anúncio corresponde aos filtros.</p>}
      {visible.map((row) => {
        const state = status33_18(row);
        return (
          <article key={row.id} style={{ borderBottom: '1px solid var(--border, #ddd)', padding: '12px 0' }}>
            <strong>{row.title}</strong>
            <p>{row.company_name} · {row.location_label || 'Local não informado'}</p>
            <p>
              <strong>{LABELS_33_18[state]}</strong>
              {state === 'pending'
                ? ' — visível apenas para o proprietário enquanto aguarda aprovação.'
                : ''}
            </p>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setEditing(row.id);
                  setForm(formFromRow(row));
                }}
              >
                Editar
              </button>
              {canArchive33_18(row) && (
                <button type="button" disabled={busy} onClick={() => act(row, 'archive')}>
                  Arquivar
                </button>
              )}
              {canPublish33_18(row) && (
                <button type="button" disabled={busy} onClick={() => act(row, 'publish')}>
                  Publicar aprovado
                </button>
              )}
            </div>
          </article>
        );
      })}
    </section>
  );
}
