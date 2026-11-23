import React, { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabaseClient.js';
import {
  fetchRevisionRecord,
  commitConditionalOperation,
} from '../../lib/conditionalRemoteEdits32_3_8.js';

/**
 * Optional inline cloud review for an already-uploaded focus session or note.
 * Never persists a local change and never performs a background write.
 * Mount next to an editor, passing the existing remote UUID and the current draft.
 */
export default function CloudRecordReview({ category, userId, recordId, draft }) {
  const [remote, setRemote] = useState(null);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [checkedDraft, setCheckedDraft] = useState(null);

  const supported = category === 'notes' || category === 'sessions';

  useEffect(() => {
    setRemote(null);
    setStatus('');
    setConfirmed(false);
    setCheckedDraft(null);
  }, [category, recordId, userId]);

  const compare = async () => {
    setBusy(true);
    setConfirmed(false);
    try {
      if (!supported || !userId || !recordId) throw new Error('Registro não associado a uma conta.');
      const next = await fetchRevisionRecord({
        client: supabase,
        userId,
        category,
        id: recordId,
      });
      if (!next || next.deleted_at) {
        setRemote(null);
        setStatus('Registro não encontrado ou excluído na nuvem. Nenhuma alteração enviada.');
        return;
      }
      const snapshot = JSON.stringify(draft);
      const storedData = next.record_data ?? {};
      const differs = JSON.stringify(draft) !== JSON.stringify(storedData);
      setRemote(next);
      setCheckedDraft(snapshot);
      setStatus(differs
        ? `Diferença detectada em relação à revisão ${next.revision}. Confira antes de salvar.`
        : `Revisão ${next.revision} equivalente ao rascunho apresentado.`);
    } catch (error) {
      setRemote(null);
      setStatus(error.message);
    } finally {
      setBusy(false);
    }
  };

  const saveToCloud = async () => {
    setBusy(true);
    try {
      if (!confirmed || !remote || !checkedDraft || checkedDraft !== JSON.stringify(draft)) {
        throw new Error('O rascunho mudou. Compare novamente e confirme a operação.');
      }
      if (!draft || typeof draft !== 'object' || Array.isArray(draft)) {
        throw new Error('Rascunho inválido.');
      }
      const operation = category === 'notes'
        ? { title: draft.title, body: draft.body, record_data: draft }
        : { title: draft.title, note: draft.note, rating: draft.rating, record_data: draft };
      const result = await commitConditionalOperation({
        client: supabase,
        userId,
        category,
        base: remote,
        operation,
        confirmation: 'SALVAR',
      });
      if (result.status === 'conflict') {
        setStatus('Conflito: a nuvem mudou. Nenhuma alteração aplicada. Compare novamente.');
      } else {
        setStatus('Alteração confirmada na nuvem. O registro local permanece inalterado.');
      }
      setRemote(null);
      setCheckedDraft(null);
      setConfirmed(false);
    } catch (error) {
      setStatus(error.message);
      setConfirmed(false);
    } finally {
      setBusy(false);
    }
  };

  if (!supported || !userId || !recordId) return null;

  return (
    <section aria-label="Revisão da nuvem" className="cloud-record-review">
      <button type="button" disabled={busy} onClick={compare}>
        {busy ? 'Verificando…' : 'Comparar com a nuvem'}
      </button>
      {remote && (
        <div>
          <small>Revisão remota: {remote.revision}. O envio é manual e não altera a cópia local.</small>
          <label style={{ display: 'block', marginTop: 8 }}>
            <input type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} />
            Confirmo o envio deste rascunho, sabendo que substituirá a versão remota se a revisão ainda coincidir.
          </label>
          <button type="button" disabled={busy || !confirmed} onClick={saveToCloud}>
            Salvar revisão na nuvem
          </button>
        </div>
      )}
      {status && <p role="status">{status}</p>}
    </section>
  );
}
