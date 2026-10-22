import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient.js';
import {
  previewNewRecords,
  uploadNewRecords,
} from '../lib/manualIncrementalUpload32_3_5B.js';

const CATEGORIES = [
  { id: 'notes', label: 'Notas' },
  { id: 'sessions', label: 'Sessões de Foco' },
];

/** Envio manual e insert-only; nunca transmite ou substitui dados automaticamente. */
export default function AccountIncrementalUpload32_4_3({ userId }) {
  const [category, setCategory] = useState('notes');
  const [preview, setPreview] = useState(null);
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    setPreview(null);
    setConfirmed(false);
    setMessage('');
  }, [category, userId]);

  async function inspect() {
    if (!supabase || busy) return;
    setBusy(true);
    setMessage('');
    setConfirmed(false);
    setPreview(null);
    try {
      const result = await previewNewRecords({
        client: supabase,
        storage: window.localStorage,
        userId,
        category,
      });
      setPreview({
        totalLocal: result.totalLocal,
        pending: result.newRows.length,
        existing: result.existingIds.length,
      });
    } catch (error) {
      setMessage(`Prévia indisponível: ${error.message}`);
    } finally {
      setBusy(false);
    }
  }

  async function send() {
    if (!supabase || busy || !confirmed || !preview || preview.pending === 0 || preview.pending > 100) return;
    setBusy(true);
    setMessage('');
    try {
      const result = await uploadNewRecords({
        client: supabase,
        storage: window.localStorage,
        userId,
        category,
        confirm: 'ENVIAR_NOVOS',
        max: 100,
      });
      setMessage(`${result.inserted} registro(s) novo(s) enviado(s); ${result.skipped} já existia(m). Nenhum registro remoto foi substituído.`);
      setPreview(null);
      setConfirmed(false);
    } catch (error) {
      setMessage(`Envio interrompido: ${error.message}. Consulte novamente antes de repetir; parte do lote pode ter sido enviada.`);
      setPreview(null);
      setConfirmed(false);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="nexo-account-import" aria-label="Enviar Foco e Notas para Supabase">
      <h3>Enviar Foco e Notas</h3>
      <p>Envio manual para sua conta. Somente registros novos são inseridos: não sobrescreve, não exclui e não sincroniza automaticamente.</p>
      <label htmlFor="nexo-cloud-upload-category">Categoria</label>
      <select
        id="nexo-cloud-upload-category"
        value={category}
        disabled={busy}
        onChange={(event) => setCategory(event.target.value)}
      >
        {CATEGORIES.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
      </select>
      <button type="button" onClick={inspect} disabled={busy || !supabase}>
        {busy ? 'Processando…' : 'Verificar registros novos'}
      </button>
      {preview && (
        <div className="nexo-account-import-option">
          <p>Locais: <strong>{preview.totalLocal}</strong> · Novos: <strong>{preview.pending}</strong> · Já existentes: <strong>{preview.existing}</strong></p>
          {preview.pending > 100 && <p>Mais de 100 registros novos: esta etapa não envia lotes grandes. Revise a situação antes de prosseguir.</p>}
          {preview.pending > 0 && preview.pending <= 100 && (
            <>
              <label>
                <input
                  type="checkbox"
                  checked={confirmed}
                  disabled={busy}
                  onChange={(event) => setConfirmed(event.target.checked)}
                />
                <span>Revisei o backup e autorizo enviar apenas registros novos desta categoria para minha conta.</span>
              </label>
              <button type="button" onClick={send} disabled={busy || !confirmed}>
                Enviar {preview.pending} registro(s) novo(s)
              </button>
            </>
          )}
        </div>
      )}
      {message && <p role="status" aria-live="polite">{message}</p>}
    </section>
  );
}
