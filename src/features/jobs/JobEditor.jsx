import React from 'react';
import { Check, FloppyDisk, Plus, Trash } from '@phosphor-icons/react';
import { JOB_CATEGORIES, JOB_MODALITIES, JOB_STATUSES, validateJob } from '../../lib/jobRecords.js';

const EMPTY = {
  title: '',
  company: '',
  location: '',
  category: 'Tecnologia',
  modality: 'Não informado',
  salary: '',
  type: '',
  url: '',
  description: '',
  notes: '',
  status: 'Disponível',
  source: 'manual',
};

const MANAGE_CATEGORIES = '__manage_categories__';

export default function JobEditor({
  job, onSave, onCancel, customCategories = [], onAddCategory, onRenameCategory, onDeleteCategory,
}) {
  const [draft, setDraft] = React.useState(() => {
    const savedType = typeof job?.type === 'string' ? job.type.trim() : '';
    return {
      ...EMPTY,
      ...job,
      type: savedType.toLocaleLowerCase('pt-BR') === 'click' ? '' : savedType,
    };
  });
  const [newCategory, setNewCategory] = React.useState('');
  const [categoryEdits, setCategoryEdits] = React.useState(() => (
    Object.fromEntries(customCategories.map((category) => [category, category]))
  ));
  const [categoryManagementOpen, setCategoryManagementOpen] = React.useState(false);
  const [error, setError] = React.useState('');
  const errorRef = React.useRef(null);
  React.useEffect(() => { if (error) errorRef.current?.focus(); }, [error]);
  const categoryOptions = [...JOB_CATEGORIES, ...customCategories];
  React.useEffect(() => {
    setCategoryEdits(Object.fromEntries(customCategories.map((category) => [category, category])));
  }, [customCategories]);
  const change = (key) => (event) => {
    setDraft((previous) => ({ ...previous, [key]: event.target.value }));
    setError('');
  };
  const changeCategory = (event) => {
    if (event.target.value === MANAGE_CATEGORIES) {
      setCategoryManagementOpen(true);
      return;
    }
    change('category')(event);
  };
  const addCategory = () => {
    const category = newCategory.trim();
    if (!category) return setError('Informe o nome da nova área.');
    if (customCategories.length >= 3) return setError('Você pode criar no máximo 3 áreas novas.');
    if (categoryOptions.some((item) => item.toLocaleLowerCase('pt-BR') === category.toLocaleLowerCase('pt-BR'))) {
      return setError('Essa área já existe.');
    }
    onAddCategory(category);
    setDraft((previous) => ({ ...previous, category }));
    setNewCategory('');
    return setError('');
  };
  const renameCategory = (category) => {
    const nextCategory = (categoryEdits[category] || '').trim();
    if (!nextCategory) return setError('Informe o novo nome da área.');
    if (nextCategory.toLocaleLowerCase('pt-BR') === category.toLocaleLowerCase('pt-BR')) return;
    if (categoryOptions.some((item) => item !== category
      && item.toLocaleLowerCase('pt-BR') === nextCategory.toLocaleLowerCase('pt-BR'))) {
      return setError('Essa área já existe.');
    }
    onRenameCategory(category, nextCategory);
    setDraft((previous) => (
      previous.category === category ? { ...previous, category: nextCategory } : previous
    ));
    return setError('');
  };
  const deleteCategory = (category) => {
    onDeleteCategory(category);
    setDraft((previous) => (
      previous.category === category ? { ...previous, category: 'Outros' } : previous
    ));
    setError('');
  };
  const submit = (event) => {
    event.preventDefault();
    try {
      onSave(validateJob(draft));
    } catch (cause) {
      setError(cause.message);
    }
  };

  return (
    <form className="nexo-job-editor" onSubmit={submit} aria-label={job ? 'Editar oportunidade' : 'Cadastrar oportunidade'} noValidate={false}>
      <div className="nexo-job-editor-head">
        <h2>{job ? 'Editar oportunidade' : 'Nova oportunidade'}</h2>
      </div>
      <label>Cargo *
        <input required autoComplete="off" maxLength={120} value={draft.title} onChange={change('title')} placeholder="Ex.: Desenvolvedor Front-End Jr." />
      </label>
      <label>Empresa *
        <input required autoComplete="organization" maxLength={120} value={draft.company} onChange={change('company')} placeholder="Nome da empresa" />
      </label>
      <label>Localização
        <input maxLength={120} value={draft.location} onChange={change('location')} placeholder="Cidade, estado ou remoto" />
      </label>
      <div className="nexo-job-editor-grid">
        <label>Área
          <select value={draft.category} onChange={changeCategory}>
            {categoryOptions.map((item) => <option key={item}>{item}</option>)}
            <option value={MANAGE_CATEGORIES}>Gerenciar áreas...</option>
          </select>
        </label>
        <label>Modalidade
          <select value={draft.modality} onChange={change('modality')}>
            {JOB_MODALITIES.map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>
      </div>
      {categoryManagementOpen && (
        <section className="nexo-job-category-management" aria-label="Gerenciar áreas">
          <div className="nexo-job-category-management-head">
            <span>Gerenciar áreas</span>
            <button type="button" onClick={() => setCategoryManagementOpen(false)}>Fechar</button>
          </div>
          <div className="nexo-job-category-add">
            <div className="nexo-job-category-field">
              <label htmlFor="new-job-category">Adicionar área</label>
              <input
                id="new-job-category"
                maxLength={80}
                value={newCategory}
                onChange={(event) => {
                  setNewCategory(event.target.value);
                  setError('');
                }}
                placeholder="Ex.: Marketing"
                disabled={customCategories.length >= 3}
              />
            </div>
            <button
              type="button"
              onClick={addCategory}
              disabled={customCategories.length >= 3}
              aria-label="Adicionar área"
              title="Adicionar área"
            >
              <Plus size={16} aria-hidden="true" />
            </button>
          </div>
          {customCategories.length > 0 && (
            <div className="nexo-job-category-edits">
              <span>Editar áreas personalizadas</span>
              {customCategories.map((category) => (
                <div className="nexo-job-category-edit" key={category}>
                  <input
                    aria-label={`Novo nome para ${category}`}
                    maxLength={80}
                    value={categoryEdits[category] || ''}
                    onChange={(event) => {
                      setCategoryEdits((current) => ({ ...current, [category]: event.target.value }));
                      setError('');
                    }}
                  />
                  <button
                    type="button"
                    className="nexo-job-category-save"
                    onClick={() => renameCategory(category)}
                    aria-label={`Salvar novo nome de ${category}`}
                    title="Salvar nome da área"
                  >
                    <FloppyDisk size={16} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="nexo-job-category-delete"
                    onClick={() => deleteCategory(category)}
                    aria-label={`Excluir área ${category}`}
                    title="Excluir área"
                  >
                    <Trash size={16} aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
      <div className="nexo-job-editor-grid">
        <label>Remuneração (opcional)
          <input maxLength={80} value={draft.salary} onChange={change('salary')} placeholder="Ex.: R$ 3.000" />
        </label>
        <label>Tipo de contrato
          <input autoComplete="new-password" maxLength={80} value={draft.type} onChange={change('type')} placeholder="CLT, PJ, estágio..." />
        </label>
      </div>
      <label>Link da vaga
        <input type="url" inputMode="url" autoComplete="url" value={draft.url} onChange={change('url')} placeholder="https://..." />
      </label>
      <label>Descrição
        <textarea rows={3} maxLength={3000} value={draft.description} onChange={change('description')} placeholder="Requisitos e responsabilidades" />
      </label>
      <label>Situação
        <select value={draft.status} onChange={change('status')}>
          {JOB_STATUSES.map((item) => <option key={item}>{item}</option>)}
        </select>
      </label>
      {error && <p className="nexo-job-error" role="alert" tabIndex={-1} ref={errorRef}>{error}</p>}
      <div className="nexo-job-editor-actions">
        <button
          type="submit"
          className={`primary focus-settings-save nexo-welcome-start-button nexo-welcome-neobrutalist-button${job ? ' nexo-job-editor-save-changes' : ''}`}
        >
          {job ? 'Salvar alterações' : 'Salvar vaga'}
          <span className="nexo-welcome-neobrutalist-icon nexo-welcome-neobrutalist-icon-small">
            {job ? <Check size={11} aria-hidden="true" /> : <Plus size={11} aria-hidden="true" />}
          </span>
        </button>
      </div>
    </form>
  );
}
