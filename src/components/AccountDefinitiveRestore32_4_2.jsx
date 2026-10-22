import React, { useState } from 'react';
import { supabase } from '../lib/supabaseClient.js';
import {
  previewDefinitiveRestore,
  restoreDefinitiveToEmpty,
} from '../lib/restoreDefinitive32_4_1.js';

const CATEGORIES = [
  { id: 'notes', label: 'Notas' },
  { id: 'sessions', label: 'Sessões de Foco' },
];

export default function AccountDefinitiveRestore32_4_2({ userId }) {
  const [previews, setPreviews] = useState({});
  const [busy, setBusy] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [message, setMessage] = useState('');
  const [restored, setRestored] = useState(false);

  async function inspect() {
    if (busy || !supabase) return;
    setBusy(true);
    setMessage('');
    setPreviews({});
    setConfirmed(false);
    setRestored(false);
    try {
      const result = {};
      for (const item of CATEGORIES) {
        result[item.id] = await previewDefinitiveRestore({
          client: supabase,
          storage: window.localStorage,
          userId,
          category: item.id,
        });
      }
      setPreviews(result);
    } catch (error) {
      setMessage(`Consulta não concluída: ${error.message}`);
    } finally {
      setBusy(false);
    }
  }

  async function restore(category) {
    if (!confirmed || busy || !previews[category]?.canRestore) return;
    setBusy(true);
    setMessage('');
    try {
      const result = await restoreDefinitiveToEmpty({
        client: supabase,
        storage: window.localStorage,
        userId,
        category,
        confirm: 'RESTAURAR_CATEGORIA_VAZIA',
      });
      setMessage(`${result.restored} registro(s) restaurado(s). Recarregue o NEXO para atualizar a interface.`);
      setRestored(Boolean(result.restored));
      setPreviews({});
      setConfirmed(false);
    } catch (error) {
      setMessage(`Restauração bloqueada: ${error.message}`);
      setPreviews({});
      setConfirmed(false);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="nexo-account-import" aria-label="Recuperar registros definitivos do Supabase">
      <h3>Recuperar Foco e Notas</h3>
      <p>Consulte as tabelas da sua conta no Supabase. A recuperação é manual e só funciona se a categoria deste dispositivo estiver vazia. Nenhum dado existente será substituído.</p>
      <button type="button" disabled={busy || !supabase} onClick={inspect}>
        {busy ? 'Verificando…' : 'Verificar registros da nuvem'}
      </button>
      {CATEGORIES.filter((item) => previews[item.id]).map((item) => {
        const preview = previews[item.id];
        const status = preview.reason === 'local-not-empty'
          ? 'Já existem dados neste dispositivo — restauração bloqueada'
          : preview.canRestore
            ? `${preview.remoteCount} registro(s) disponível(is)`
            : 'Sem registros para restaurar';
        return (
          <div key={item.id} className="nexo-account-import-option">
            <span><strong>{item.label}</strong> — {status}</span>
            {preview.canRestore && (
              <button type="button" disabled={busy || !confirmed} onClick={() => restore(item.id)}>
                Restaurar {item.label}
              </button>
            )}
          </div>
        );
      })}
      {Object.values(previews).some((value) => value.canRestore) && (
        <label className="nexo-account-import-option">
          <input
            type="checkbox"
            checked={confirmed}
            disabled={busy}
            onChange={(event) => setConfirmed(event.target.checked)}
          />
          <span>Confirmo que desejo restaurar apenas categorias locais vazias, sem mesclar nem substituir dados.</span>
        </label>
      )}
      {message && <p role="status" aria-live="polite">{message}</p>}
      {restored && (
        <button type="button" onClick={() => window.location.reload()}>
          Recarregar NEXO
        </button>
      )}
    </section>
  );
}
