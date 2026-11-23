import React from 'react';
import { CaretDown, CaretUp } from '@phosphor-icons/react';
import { summarizeJobText } from '../../lib/jobText.js';

export default function JobTextEntry({ onCreateJob }) {
  const [expanded, setExpanded] = React.useState(false);
  const [text, setText] = React.useState('');
  const [preview, setPreview] = React.useState(null);
  const [error, setError] = React.useState('');

  const analyze = () => {
    try {
      setPreview(summarizeJobText(text));
      setError('');
    } catch (cause) {
      setPreview(null);
      setError(cause.message);
    }
  };

  const create = () => {
    if (!preview) return;
    onCreateJob(preview);
    setText('');
    setPreview(null);
    setExpanded(false);
  };

  return (
    <section className="nexo-job-text-entry" aria-label="Adicionar vaga por texto">
      <div className="nexo-job-text-entry-heading">
        <div>
          <h3>Adicionar vaga por texto</h3>
          <p>Use o motor local de organização para transformar um resumo em uma vaga revisável.</p>
        </div>
        <button
          type="button"
          className="nexo-job-text-entry-toggle"
          aria-expanded={expanded}
          aria-label={expanded ? 'Recolher adição de vaga por texto' : 'Expandir adição de vaga por texto'}
          title={expanded ? 'Recolher' : 'Expandir'}
          onClick={() => setExpanded((current) => !current)}
        >
          {expanded
            ? <CaretUp size={18} weight="bold" aria-hidden="true" />
            : <CaretDown size={18} weight="bold" aria-hidden="true" />}
        </button>
      </div>
      {expanded && (
        <>
          <p>
            Cole o resumo de uma oportunidade. O aplicativo organiza os dados no dispositivo para você
            revisar antes de salvar. Nada é enviado para fora.
          </p>
          <label htmlFor="nexo-job-text">Texto da vaga</label>
          <textarea
            id="nexo-job-text"
            value={text}
            onChange={(event) => {
              setText(event.target.value);
              setPreview(null);
              setError('');
            }}
            placeholder={'Desenvolvedor Front-End\nEmpresa: Exemplo\nLocal: Remoto\nModalidade: Remoto\nSalário: R$ 4.500'}
            rows={5}
          />
          <button
            type="button"
            className="nexo-jobs-edit-button"
            onClick={analyze}
            disabled={!text.trim()}
          >
            Organizar informações
          </button>
          {error && <p role="alert" className="nexo-job-text-entry-error">{error}</p>}
          {preview && (
            <div className="nexo-job-text-entry-preview">
              <strong>Prévia da vaga</strong>
              <dl>
                <div><dt>Cargo</dt><dd>{preview.title}</dd></div>
                <div><dt>Empresa</dt><dd>{preview.company}</dd></div>
                <div><dt>Local</dt><dd>{preview.location || 'Não informado'}</dd></div>
                <div><dt>Modalidade</dt><dd>{preview.modality}</dd></div>
                <div><dt>Remuneração</dt><dd>{preview.salary || 'Não informada'}</dd></div>
              </dl>
              <button type="button" className="nexo-jobs-edit-button" onClick={create}>
                Revisar e editar vaga
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
