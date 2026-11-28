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
    <section className="nexo-job-text-entry" aria-label="adicionar vaga por texto">
      <div className="nexo-job-text-entry-heading">
        <div>
          <h3>adicionar vaga por texto</h3>
          <p>use o motor local de organização para transformar um resumo em uma vaga revisável.</p>
        </div>
        <button
          type="button"
          className="nexo-job-text-entry-toggle"
          aria-expanded={expanded}
          aria-label={expanded ? 'recolher adição de vaga por texto' : 'expandir adição de vaga por texto'}
          title={expanded ? 'recolher' : 'expandir'}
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
          <label htmlFor="nexo-job-text">texto da vaga</label>
          <textarea
            id="nexo-job-text"
            value={text}
            onChange={(event) => {
              setText(event.target.value);
              setPreview(null);
              setError('');
            }}
            placeholder={'desenvolvedor front-end\nempresa: exemplo\nlocal: remoto\nmodalidade: remoto\nsalário: R$ 4.500'}
            rows={5}
          />
          <button
            type="button"
            className="nexo-jobs-edit-button"
            onClick={analyze}
            disabled={!text.trim()}
          >
            organizar informações
          </button>
          {error && <p role="alert" className="nexo-job-text-entry-error">{error}</p>}
          {preview && (
            <div className="nexo-job-text-entry-preview">
              <strong>prévia da vaga</strong>
              <dl>
                <div><dt>cargo</dt><dd>{preview.title}</dd></div>
                <div><dt>empresa</dt><dd>{preview.company}</dd></div>
                <div><dt>local</dt><dd>{preview.location || 'não informado'}</dd></div>
                <div><dt>modalidade</dt><dd>{preview.modality}</dd></div>
                <div><dt>remuneração</dt><dd>{preview.salary || 'não informada'}</dd></div>
              </dl>
              <button type="button" className="nexo-jobs-edit-button" onClick={create}>
                revisar e editar vaga
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
