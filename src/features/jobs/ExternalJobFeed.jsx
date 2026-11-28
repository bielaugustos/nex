import React from 'react';
import {
  fetchExternalFeed, mergeExternalJobs, validateFeedUrl,
} from '../../lib/externalJobs.js';
import { previewExternalSync, syncExternalJobs } from '../../lib/externalJobSync.js';

export default function ExternalJobFeed({ jobs, setJobs, onNotice }) {
  const [url, setUrl] = React.useState('');
  const [preview, setPreview] = React.useState(null);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState('');
  const [updateDetails, setUpdateDetails] = React.useState(false);
  const controller = React.useRef(null);

  React.useEffect(() => () => controller.current?.abort(), []);

  const consult = async () => {
    controller.current?.abort();
    const next = new AbortController();
    controller.current = next;
    setLoading(true);
    setPreview(null);
    setError('');
    try {
      const result = await fetchExternalFeed(url, { signal: next.signal });
      if (!next.signal.aborted) setPreview(result);
    } catch (cause) {
      if (!next.signal.aborted) setError(cause.message || 'não foi possível consultar o feed.');
    } finally {
      if (!next.signal.aborted) setLoading(false);
    }
  };

  const syncPreview = preview
    ? previewExternalSync(jobs, preview, validateFeedUrl(url))
    : null;

  const importJobs = () => {
    if (!preview) return;
    const endpoint = validateFeedUrl(url);
    const outcome = mergeExternalJobs(jobs, preview);
    setJobs((current) => {
      const synced = syncExternalJobs(
        current,
        preview,
        endpoint,
        Date.now(),
        { updateDetails },
      );
      return mergeExternalJobs(synced, preview).jobs;
    });
    onNotice(`${outcome.added} nova(s) vaga(s). Vagas verificadas; dados locais preservados.`);
    setPreview(null);
  };

  return (
    <section className="nexo-external-feed" aria-label="revisar anúncios externos">
      <h3>revisar anúncios externos</h3>
      <p>
        Consulte novamente o mesmo feed HTTPS usado na importação. A ausência de uma vaga
        não encerra a candidatura automaticamente.
      </p>
      <label htmlFor="nexo-feed-url">url do feed json</label>
      <div className="nexo-external-feed-controls">
        <input
          id="nexo-feed-url"
          type="url"
          value={url}
          onChange={(event) => {
            setUrl(event.target.value);
            setPreview(null);
          }}
          placeholder="https://exemplo.org/vagas.json"
        />
        <button type="button" onClick={consult} disabled={loading || !url.trim()}>
          {loading ? 'consultando…' : 'consultar'}
        </button>
      </div>
      {error && <p role="alert" className="nexo-external-feed-error">{error}</p>}
      {preview && (
        <div className="nexo-external-feed-preview">
          <p><strong>{preview.length} vagas</strong> encontradas. Confira a origem antes de importar.</p>
          <ul>
            {preview.slice(0, 5).map((job) => (
              <li key={job.externalKey}>{job.title} · {job.company}</li>
            ))}
          </ul>
          {preview.length > 5 && <p>Mais {preview.length - 5} vagas no feed.</p>}
          {syncPreview && (
            <p>
              Já salvas: {syncPreview.tracked}. Presentes: {syncPreview.present}.
              Ausentes: {syncPreview.missing}. Alteradas: {syncPreview.changed}.
              Novas: {syncPreview.newJobs}.
            </p>
          )}
          <p>o status, notas, histórico e preparação das candidaturas serão preservados.</p>
          <label className="nexo-external-sync-option">
            <input
              type="checkbox"
              checked={updateDetails}
              onChange={(event) => setUpdateDetails(event.target.checked)}
            />
            atualizar também os dados públicos das vagas existentes
          </label>
          <button type="button" onClick={importJobs}>importar novas e verificar existentes</button>
        </div>
      )}
    </section>
  );
}
