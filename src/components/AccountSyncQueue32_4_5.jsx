import React, { useCallback, useEffect, useState } from 'react';
import { readOperations, summarizeOperations } from '../lib/syncQueue32_4_5.mjs';
import { processSupervisedQueue } from '../lib/supervisedQueueProcessor32_4_7.mjs';
import {
  inspectQueuedConflict,
  reviewInterruptedQueue,
} from '../lib/queueRecovery32_4_8.mjs';
import { previewNewRecords } from '../lib/manualIncrementalUpload32_3_5B.js';
import { compareQueuedConflict } from '../lib/compareConflict32_4_9.mjs';
import { resolveQueuedConflict } from '../lib/resolveConflict32_4_10.mjs';
import { scopedStorage, accountScope } from '../lib/accountStorage32_3_3.js';
import { supabase } from '../lib/supabaseClient.js';

/** Painel autenticado com ações explícitas; nunca executa trabalho em background. */
export default function AccountSyncQueue32_4_5({ userId }) {
  const [items, setItems] = useState([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [inspected, setInspected] = useState(null);
  const [comparison, setComparison] = useState(null);
  const [decision, setDecision] = useState('');
  const [approved, setApproved] = useState(false);

  const refresh = useCallback(() => {
    try {
      setItems(readOperations(window.localStorage, userId));
      setError('');
    } catch (cause) {
      setItems([]);
      setError(cause.message);
    }
  }, [userId]);

  useEffect(() => {
    refresh();
    window.addEventListener('storage', refresh);
    window.addEventListener('focus', refresh);
    return () => {
      window.removeEventListener('storage', refresh);
      window.removeEventListener('focus', refresh);
    };
  }, [refresh]);

  useEffect(() => {
    setConfirmed(false);
    setNotice('');
    setInspected(null);
    setComparison(null);
    setDecision('');
    setApproved(false);
  }, [userId]);

  const counts = summarizeOperations(items);

  async function review() {
    if (busy || !supabase) return;
    setBusy(true);
    setNotice('');
    setInspected(null);
    try {
      const result = await reviewInterruptedQueue({
        client: supabase,
        storage: window.localStorage,
        userId,
        preview: previewNewRecords,
      });
      const ready = result.results.filter((item) => item.status === 'pending').length;
      setNotice(`Revisadas ${result.reviewed} pendências. Prontas para autorização: ${ready}. Consulte a fila antes de enviar.`);
    } catch (cause) {
      setNotice(`Não foi possível revisar: ${cause.message}`);
    } finally {
      setBusy(false);
      refresh();
    }
  }

  async function inspect(category, recordId) {
    if (busy || !supabase) return;
    setBusy(true);
    setInspected(null);
    try {
      setInspected(await inspectQueuedConflict({
        client: supabase,
        storage: window.localStorage,
        userId,
        category,
        recordId,
      }));
    } catch (cause) {
      setNotice(`Consulta recusada: ${cause.message}`);
    } finally {
      setBusy(false);
      refresh();
    }
  }

  async function compare(category, recordId) {
    if (busy || !supabase) return;
    setBusy(true);
    setComparison(null);
    setDecision('');
    setApproved(false);
    setNotice('');
    try {
      setComparison(await compareQueuedConflict({
        client: supabase,
        storage: window.localStorage,
        userId,
        category,
        recordId,
        scopedStorage,
        accountScope,
      }));
    } catch (cause) {
      setNotice(`Comparação indisponível: ${cause.message}`);
    } finally {
      setBusy(false);
      refresh();
    }

    async function resolve() {
      if (busy || !approved || !decision || !comparison || !supabase) return;
      setBusy(true);
      setNotice('');
      try {
        const outcome = await resolveQueuedConflict({
          client: supabase,
          storage: window.localStorage,
          userId,
          category: comparison.category,
          recordId: comparison.recordId,
          decision,
          confirmation: decision === 'keep_remote' ? 'DESCARTAR PENDENCIA' : 'ENVIAR VERSAO LOCAL',
          scopedStorage,
          accountScope,
        });
        const messages = {
          pending_discarded: 'Pendência retirada da fila. Sua edição local continua salva; a nuvem não foi alterada.',
          applied: `Versão local aceita pelo servidor (revisão ${outcome.remoteRevision}).`,
          conflict: 'Conflito de revisão: nada foi sobrescrito. Compare novamente.',
          changed_after_send: 'O servidor aceitou o envio, mas os dados locais mudaram durante a operação. Nova revisão necessária.',
        };
        setNotice(messages[outcome.status] || `Resultado: ${outcome.status}`);
      } catch (cause) {
        setNotice(`Resolução não concluída: ${cause.message}`);
      } finally {
        setBusy(false);
        setComparison(null);
        setDecision('');
        setApproved(false);
        refresh();
      }
    }
  }

  async function run() {
    if (!confirmed || busy || !supabase) return;
    setBusy(true);
    setNotice('');
    try {
      const result = await processSupervisedQueue({
        client: supabase,
        storage: window.localStorage,
        userId,
        confirmation: 'CONFIRMO_INSERCOES',
        preview: previewNewRecords,
      });
      const summary = result.results.reduce((accumulator, item) => {
        accumulator[item.status] = (accumulator[item.status] || 0) + 1;
        return accumulator;
      }, {});
      setNotice(`Processadas ${result.processed} operações. Confirmadas: ${summary.confirmed || 0}. Para revisão: ${summary.needs_review || 0}. Em espera: ${summary.awaiting_connection || 0}. Confira a lista abaixo.`);
    } catch (cause) {
      setNotice(`Operação interrompida: ${cause.message}`);
    } finally {
      setBusy(false);
      setConfirmed(false);
      refresh();
    }
  }

  const reviewable = ['needs_review', 'conflict'];

  return (
    <section className="nexo-account-import" aria-label="Fila de sincronização">
      <h3>Fila local de sincronização</h3>
      <p>Novos registros podem ser enviados após sua confirmação. Edições, exclusões e registros remotos existentes exigem revisão. Nenhum envio automático.</p>
      {error ? (
        <p role="alert">{error}</p>
      ) : (
        <>
          <p role="status">
            Pendentes: {counts.pending} · Sem conexão: {counts.awaiting_connection} ·
            Conflitos: {counts.conflict} · Revisão necessária: {counts.needs_review} ·
            Confirmadas: {counts.confirmed}
          </p>
          {counts.pending > 0 && (
            <>
              <label>
                <input
                  type="checkbox"
                  checked={confirmed}
                  disabled={busy}
                  onChange={(event) => setConfirmed(event.target.checked)}
                />
                {' '}Autorizo inserir somente registros novos, após verificar minha conta e o destino Supabase.
              </label>
              <button type="button" disabled={busy || !confirmed || !supabase} onClick={run}>
                {busy ? 'Processando…' : 'Processar até 20 pendências'}
              </button>
            </>
          )}
          {counts.awaiting_connection > 0 && (
            <button type="button" disabled={busy || !supabase} onClick={review}>
              Reavaliar operações sem conexão (sem enviar)
            </button>
          )}
          {items.length > 0 && (
            <details>
              <summary>Ver operações ({items.length})</summary>
              <ul>
                {items.slice(-30).reverse().map((row) => (
                  <li key={`${row.category}:${row.recordId}`}>
                    {row.category === 'notes' ? 'Nota' : 'Foco'} ·
                    {' '}{row.operation === 'delete' ? 'Exclusão' : 'Alteração'} · {row.status}
                    {reviewable.includes(row.status) && (
                      <>
                        <button type="button" disabled={busy || !supabase} onClick={() => inspect(row.category, row.recordId)}>
                          Consultar revisão remota
                        </button>
                        <button type="button" disabled={busy || !supabase} onClick={() => compare(row.category, row.recordId)}>
                          Comparar conteúdos
                        </button>
                      </>
                    )}
                  </li>
                ))}
              </ul>
            </details>
          )}
          {inspected && (
            <div role="status" aria-live="polite">
              <strong>Revisão remota (somente leitura)</strong>
              <p>Categoria: {inspected.category === 'notes' ? 'Nota' : 'Foco'} · Registro: {inspected.recordId}</p>
              <p>Na nuvem: {inspected.remoteExists ? 'Sim' : 'Não'} · Revisão: {inspected.remoteRevision ?? '—'} · Excluído: {inspected.remoteDeleted ? 'Sim' : 'Não'}</p>
              <p>Revisão local de referência: {inspected.baseRevision ?? '—'}. Nenhuma edição ou exclusão foi aplicada.</p>
            </div>
          )}
        </>
      )}
      {comparison && (
        <section aria-label="Comparação de conflito" className="nexo-account-import" role="region">
          <h4>Comparação local × nuvem (somente leitura)</h4>
          <p>Registro: {comparison.recordId} · Base: {comparison.baseRevision ?? '—'} · Remota: {comparison.remoteRevision ?? '—'}</p>
          <p>Disponível localmente: {comparison.localExists ? 'Sim' : 'Não'} · Disponível na nuvem: {comparison.remoteExists ? 'Sim' : 'Não'} · Excluído na nuvem: {comparison.remoteDeleted ? 'Sim' : 'Não'}</p>
          <p>{comparison.differences.length} campo(s) diferente(s). Nenhum dado foi modificado.</p>
          <div style={{ maxHeight: '18rem', overflow: 'auto' }}>
            <table>
              <thead>
                <tr><th>Campo</th><th>Local</th><th>Nuvem</th></tr>
              </thead>
              <tbody>
                {comparison.differences.slice(0, 25).map((difference) => (
                  <tr key={difference.field}>
                    <th>{difference.field}</th>
                    <td><pre style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{JSON.stringify(difference.local)?.slice(0, 500)}</pre></td>
                    <td><pre style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{JSON.stringify(difference.remote)?.slice(0, 500)}</pre></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>Para resolver, revise o registro no editor com controle de revisão. A fila não foi alterada automaticamente.</p>
          <p>Escolha uma ação. O conteúdo local não será alterado. O envio usa a revisão esperada e será recusado se outro dispositivo já a tiver alterado.</p>
          <label>
            <input
              type="radio"
              name="nexo-conflict-choice"
              checked={decision === 'keep_remote'}
              disabled={busy}
              onChange={() => { setDecision('keep_remote'); setApproved(false); }}
            />
            {' '}Manter a nuvem e retirar apenas a pendência local da fila
          </label>
          <label>
            <input
              type="radio"
              name="nexo-conflict-choice"
              checked={decision === 'apply_local'}
              disabled={busy}
              onChange={() => { setDecision('apply_local'); setApproved(false); }}
            />
            {' '}Enviar versão local à nuvem somente se a revisão original ainda corresponder
          </label>
          {decision && (
            <label>
              <input
                type="checkbox"
                checked={approved}
                disabled={busy}
                onChange={(event) => setApproved(event.target.checked)}
              />
              {' '}Entendi o efeito desta escolha e confirmo a operação.
            </label>
          )}
          <button type="button" disabled={busy || !approved || !decision} onClick={resolve}>
            {busy ? 'Processando…' : 'Confirmar resolução'}
          </button>
          <button type="button" onClick={() => setComparison(null)}>Fechar comparação</button>
        </section>
      )}
      {notice && <p role="status" aria-live="polite">{notice}</p>}
    </section>
  );
}
