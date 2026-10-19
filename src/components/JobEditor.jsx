import React from 'react';
import { JOB_CATEGORIES, JOB_MODALITIES, JOB_STATUSES, validateJob } from '../lib/jobRecords.js';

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
  status: 'Interesse',
  source: 'manual',
};

export default function JobEditor({ job, onSave, onCancel }) {
  const [draft, setDraft] = React.useState(() => ({ ...EMPTY, ...job }));
  const [error, setError] = React.useState('');
  const change = (key) => (event) => {
    setDraft((previous) => ({ ...previous, [key]: event.target.value }));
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
    <form className="nexo-job-editor" onSubmit={submit}>
      <div className="nexo-job-editor-head">
        <h3>{job ? 'EDITAR OPORTUNIDADE' : 'NOVA OPORTUNIDADE'}</h3>
        <button type="button" onClick={onCancel} aria-label="Fechar formulário">Fechar</button>
      </div>
      <label>Cargo *
        <input required maxLength={120} value={draft.title} onChange={change('title')} placeholder="Ex.: Desenvolvedor Front-End Jr." />
      </label>
      <label>Empresa *
        <input required maxLength={120} value={draft.company} onChange={change('company')} placeholder="Nome da empresa" />
      </label>
      <label>Localização
        <input maxLength={120} value={draft.location} onChange={change('location')} placeholder="Cidade, estado ou remoto" />
      </label>
      <div className="nexo-job-editor-grid">
        <label>Área
          <select value={draft.category} onChange={change('category')}>
            {JOB_CATEGORIES.map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>
        <label>Modalidade
          <select value={draft.modality} onChange={change('modality')}>
            {JOB_MODALITIES.map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>
      </div>
      <div className="nexo-job-editor-grid">
        <label>Remuneração (opcional)
          <input maxLength={80} value={draft.salary} onChange={change('salary')} placeholder="Ex.: R$ 3.000" />
        </label>
        <label>Tipo de contrato
          <input maxLength={80} value={draft.type} onChange={change('type')} placeholder="CLT, PJ, estágio..." />
        </label>
      </div>
      <label>Link da vaga
        <input type="url" value={draft.url} onChange={change('url')} placeholder="https://..." />
      </label>
      <label>Descrição
        <textarea rows={3} maxLength={3000} value={draft.description} onChange={change('description')} placeholder="Requisitos e responsabilidades" />
      </label>
      {!job && (
        <label>Origem do registro
          <select value={draft.source} onChange={change('source')}>
            <option value="manual">Criada por mim</option>
            <option value="community">Compartilhada por outra pessoa</option>
          </select>
        </label>
      )}
      <label>Situação
        <select value={draft.status} onChange={change('status')}>
          {JOB_STATUSES.map((item) => <option key={item}>{item}</option>)}
        </select>
      </label>
      {error && <p className="nexo-job-error" role="alert">{error}</p>}
      <div className="nexo-job-editor-actions">
        <button type="button" onClick={onCancel}>Cancelar</button>
        <button type="submit">{job ? 'Salvar alterações' : 'Salvar vaga'}</button>
      </div>
    </form>
  );
}
