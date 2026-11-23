import React from 'react';
import { ArrowCounterClockwise, CloudArrowUp } from '@phosphor-icons/react';
import { supabase } from '../../lib/supabaseClient.js';
import { validateProfessionalProfile } from '../../lib/jobRecords.js';
import {
  loadProfessionalProfile34_93,
  saveProfessionalProfile34_93,
} from '../../lib/professionalProfileCloud34_93.mjs';

export default function ProfessionalProfileCloud34_93({ profile, onRestore }) {
  const [busy, setBusy] = React.useState(false);
  const [message, setMessage] = React.useState('');
  const [error, setError] = React.useState(false);

  async function send() {
    if (!window.confirm('Salvar uma cópia privada do perfil profissional nesta conta Supabase? Isso substituirá a cópia remota existente.')) return;
    setBusy(true);
    setError(false);
    setMessage('');
    try {
      const normalized = validateProfessionalProfile(profile);
      await saveProfessionalProfile34_93(supabase, normalized);
      setMessage('Perfil profissional salvo na conta. A cópia local foi preservada.');
    } catch (cause) {
      setError(true);
      setMessage(`${cause.message}${cause.code ? ` (${cause.code})` : ''}`);
    } finally {
      setBusy(false);
    }
  }

  async function restore() {
    setBusy(true);
    setError(false);
    setMessage('');
    try {
      const remote = await loadProfessionalProfile34_93(supabase);
      if (!remote) {
        setMessage('Nenhum perfil profissional salvo nesta conta.');
        return;
      }
      const normalized = validateProfessionalProfile(remote.profile);
      if (!window.confirm('Substituir o perfil profissional deste navegador pela cópia desta conta? Faça backup local se necessário.')) return;
      onRestore(normalized);
      setMessage('Perfil restaurado neste navegador.');
    } catch (cause) {
      setError(true);
      setMessage(`${cause.message}${cause.code ? ` (${cause.code})` : ''}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      aria-label="Perfil profissional na nuvem"
      className="nexo-professional-profile nexo-cloud-profile-card"
    >
      <div className="nexo-cloud-profile-heading">
        <div className="nexo-cloud-profile-icon" aria-hidden="true">
          <CloudArrowUp size={22} weight="duotone" />
        </div>
        <div>
          <span className="nexo-cloud-profile-eyebrow">CONTA E PRIVACIDADE</span>
          <h3>Perfil profissional na nuvem</h3>
        </div>
      </div>
      <p className="nexo-cloud-profile-description">
        Salve ou recupere seu perfil na conta conectada. O perfil é privado e não será publicado no feed de vagas.
      </p>
      <div className="nexo-cloud-profile-actions">
        <button
          className="nexo-cloud-profile-action nexo-cloud-profile-save nexo-jobs-report-button"
          type="button"
          disabled={busy || !supabase}
          onClick={send}
        >
          Salvar perfil na nuvem
          <CloudArrowUp size={15} weight="bold" aria-hidden="true" />
        </button>
        <button
          className="nexo-cloud-profile-action nexo-cloud-profile-save"
          type="button"
          disabled={busy || !supabase}
          onClick={restore}
        >
          Recuperar meu perfil
          <ArrowCounterClockwise size={15} weight="bold" aria-hidden="true" />
        </button>
      </div>
      {!supabase && <p className="nexo-cloud-profile-hint">Conecte sua conta para ativar os recursos de nuvem.</p>}
      {message && (
        <p className={`nexo-cloud-profile-status${error ? ' is-error' : ''}`} role={error ? 'alert' : 'status'}>
          {message}
        </p>
      )}
    </section>
  );
}
