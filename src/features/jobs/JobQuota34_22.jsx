import React from 'react';
import { fetchPublicationQuota34_19 } from '../../lib/jobQuota34_19.mjs';
import { supabase } from '../../lib/supabaseClient.js';

function formatRelease(nextAt) {
  if (!nextAt) return 'A cota será liberada conforme os anúncios mais antigos expirarem.';
  const date = new Date(nextAt);
  if (!Number.isFinite(date.getTime())) return 'A próxima liberação ainda não está disponível.';
  return `Próxima liberação: ${date.toLocaleString('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  })}.`;
}

export default function JobQuota34_22() {
  const [quota, setQuota] = React.useState(null);

  React.useEffect(() => {
    let active = true;
    if (!supabase) return undefined;
    fetchPublicationQuota34_19(supabase)
      .then((value) => {
        if (active) setQuota(value);
      })
      .catch(() => {
        // Visitors and unavailable staging RPCs do not get a quota card.
      });
    return () => {
      active = false;
    };
  }, []);

  if (!quota) return null;

  return (
    <aside className="nexo-job-quota" aria-label="Cota de publicações">
      <strong>{quota.used} de {quota.limit} anúncios usados nas últimas 24 horas</strong>
      <span>{quota.remaining > 0 ? `Restam ${quota.remaining} publicações.` : 'A cota diária foi atingida.'}</span>
      <small>{formatRelease(quota.nextAt)}</small>
    </aside>
  );
}
