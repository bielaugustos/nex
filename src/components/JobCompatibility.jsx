import React from 'react';
import { CheckCircle, Sparkle, WarningCircle } from '@phosphor-icons/react';
import { compareProfileToJob } from '../lib/jobMatching.js';
import '../styles/jobCompatibility.css';

export default function JobCompatibility({ profile, job }) {
  const result = compareProfileToJob(profile, job);

  return (
    <section className="nexo-compatibility" aria-label={`Compatibilidade com ${job.title}`}>
      <div className="nexo-compatibility-head">
        <div className="nexo-compatibility-title">
          <span className="nexo-compatibility-icon"><Sparkle size={18} weight="fill" aria-hidden="true" /></span>
          <div>
            <span className="nexo-compatibility-eyebrow">ANÁLISE DO PERFIL</span>
            <h4>Compatibilidade com o perfil</h4>
          </div>
        </div>
        <span className="nexo-compatibility-local">Local</span>
      </div>
      {!result.available ? (
        <p>{result.reason}</p>
      ) : result.total === 0 ? (
        <p>{result.reason}</p>
      ) : (
        <>
          <p>
            <strong>{result.matched.length} de {result.total}</strong>
            {' '}requisitos identificados ({result.percent}%).
          </p>
          <div
            className="nexo-compatibility-bar"
            role="progressbar"
            aria-valuenow={result.percent}
            aria-valuemin="0"
            aria-valuemax="100"
            aria-label="Requisitos identificados"
          >
            <span style={{ width: `${result.percent}%` }} />
          </div>
          {result.matched.length > 0 && (
            <div className="nexo-compatibility-group">
              <b><CheckCircle size={15} weight="fill" aria-hidden="true" /> Identificados no perfil</b>
              <ul>
                {result.matched.map((item) => <li key={item.requirement}>✓ {item.requirement}</li>)}
              </ul>
            </div>
          )}
          {result.missing.length > 0 && (
            <div className="nexo-compatibility-group">
              <b><WarningCircle size={15} weight="fill" aria-hidden="true" /> Não identificados — conferir</b>
              <ul>
                {result.missing.map((item) => <li key={item.requirement}>○ {item.requirement}</li>)}
              </ul>
            </div>
          )}
          <p className="nexo-compatibility-note">
            Comparação textual das informações declaradas no perfil e dos requisitos registrados. Não mede sua capacidade real,
            não elimina vagas e não envia candidaturas.
          </p>
        </>
      )}
    </section>
  );
}
