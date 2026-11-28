import React from 'react';
import { FloppyDisk, Paperclip, Trash } from '@phosphor-icons/react';
import {
  clearPreparation, normalizePreparation, savePreparation, setPreparationReviewed,
  normalizeProfessionalProfile, profileResumeText,
} from '../../lib/jobRecords.js';

export default function ApplicationPreparation({
  job, professionalProfile, onChange, onRemove, showRequirements = true,
}) {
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
      setError('anexe um arquivo pdf, txt ou json de até 5 mb.');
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
    reader.onerror = () => setError('não foi possível ler o arquivo anexado.');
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

  const useProfile = () => {
    const text = profileResumeText(normalizeProfessionalProfile(professionalProfile));
    if (!text) return;
    if ((resume.trim() || resumeFile)
      && !window.confirm('substituir o currículo deste rascunho pelo perfil profissional?')) return;
    setResume(text);
    setResumeFile(null);
    setError('');
  };

  const removeProfile = () => {
    setResume('');
    setError('');
  };

  const dirty = resume.trim() !== saved.resume
    || JSON.stringify(resumeFile) !== JSON.stringify(saved.resumeFile)
    || coverLetter.trim() !== saved.coverLetter
    || JSON.stringify(requirements) !== JSON.stringify(saved.requirements);
  const hasPreparation = Boolean(saved.resume || saved.resumeFile || saved.coverLetter || saved.requirements.length);
  const profileResume = profileResumeText(normalizeProfessionalProfile(professionalProfile));
  const isUsingProfile = Boolean(profileResume && !resumeFile && resume === profileResume);

  const removePreparation = () => {
    if (!window.confirm('remover o currículo, a carta e os requisitos salvos para esta vaga?')) return;
    const cleared = clearPreparation(job);
    if (typeof onRemove === 'function') onRemove(cleared);
    else onChange(cleared);
    setOpen(false);
  };

  return (
    <section className="nexo-preparation" aria-label={`preparação para ${job.title}`}>
      <div className="nexo-preparation-head">
        <button
          type="button"
          className="nexo-preparation-toggle"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
        >
          preparar candidatura
          <span className={hasPreparation ? 'is-prepared' : ''}>
            {hasPreparation ? '✓ Preparada' : 'rascunho'} {open ? '−' : '+'}
          </span>
        </button>
      </div>
      {open && (
        <div className="nexo-preparation-body">
          <p className="nexo-preparation-hint">
            Cole versões específicas de seu currículo e carta para esta vaga. Tudo fica salvo localmente.
            Nenhuma candidatura será enviada.
          </p>
          <form onSubmit={persist} className="nexo-preparation-form">
            <div className="nexo-preparation-actions">
              <button
                type="button"
                className={`nexo-preparation-import${isUsingProfile ? ' is-active is-removable' : ''}`}
                onClick={isUsingProfile ? removeProfile : useProfile}
                disabled={!profileResume}
                aria-pressed={isUsingProfile}
              >
                {isUsingProfile ? 'remover perfil do currículo' : 'usar perfil no currículo'}
              </button>
              {hasPreparation && (
                <button
                  type="button"
                  className="nexo-preparation-remove entry-action-delete"
                  onClick={removePreparation}
                  aria-label="remover preparação"
                  title="remover preparação"
                >
                  <Trash size={17} aria-hidden="true" />
                </button>
              )}
            </div>
            <label>
              currículo adaptado
              <span className="nexo-preparation-file-control">
                <input
                  type="file"
                  accept=".pdf,.txt,.json,application/pdf,text/plain,application/json"
                  onChange={attachResume}
                  aria-label="anexar currículo em pdf, txt ou json"
                />
                <Paperclip size={17} aria-hidden="true" />
                <span>{resumeFile?.name || (resume ? 'currículo em texto salvo' : 'anexar pdf, txt ou json')}</span>
              </span>
            </label>
            <label>
              carta de apresentação
              <textarea
                rows={5}
                maxLength={10000}
                value={coverLetter}
                onChange={(event) => setCoverLetter(event.target.value)}
                placeholder="escreva sua apresentação para esta oportunidade"
              />
            </label>
            {showRequirements && (
              <fieldset>
                <legend>
                  requisitos da vaga ({requirements.filter((item) => item.done).length}/{requirements.length})
                </legend>
                {requirements.map((item) => (
                  <div key={item.id} className="nexo-preparation-requirement">
                    <label>
                      <button
                        type="button"
                        className={`nexo-preparation-switch${item.done ? ' is-on' : ''}`}
                        role="switch"
                        aria-checked={item.done}
                        aria-label={`${item.done ? 'concluído' : 'pendente'}: ${item.text}`}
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
                      aria-label={`remover ${item.text}`}
                    >
                      ×
                    </button>
                  </div>
                ))}
                <div className="nexo-preparation-add">
                  <input
                    aria-label="novo requisito"
                    maxLength={200}
                    value={newRequirement}
                    onChange={(event) => setNewRequirement(event.target.value)}
                    placeholder="ex.: react e javascript"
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
            <button
              type="submit"
              className="nexo-preparation-save nexo-welcome-start-button nexo-welcome-neobrutalist-button"
              disabled={!dirty}
            >
              salvar preparação
              <span className="nexo-welcome-neobrutalist-icon nexo-welcome-neobrutalist-icon-small">
                <FloppyDisk size={11} aria-hidden="true" />
              </span>
            </button>
          </form>
          <p className="nexo-preparation-hint">
            A revisão não altera a etapa da candidatura e não autoriza envio automático.
          </p>
        </div>
      )}
    </section>
  );
}
