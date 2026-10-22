import React, { useState } from 'react';
import { supabase } from '../lib/supabaseClient.js';
import { fetchRevisionRecord, commitConditionalOperation } from '../lib/conditionalRemoteEdits32_3_8.js';

/** Explicit developer/beta maintenance control; no background synchronization. */
export default function AccountRevisionEditor({ userId }) {
  const [category, setCategory] = useState('notes');
  const [id, setId] = useState('');
  const [base, setBase] = useState(null);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [rating, setRating] = useState('');
  const [raw, setRaw] = useState('{}');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  async function load() {
    setBusy(true);
    setMessage('');
    setBase(null);
    setConfirmDelete(false);
    try {
      const record = await fetchRevisionRecord({
        client: supabase,
        userId,
        category,
        id: id.trim(),
      });
      if (!record) {
        setMessage('Registro não encontrado nesta conta.');
        return;
      }
      setBase(record);
      setTitle(record.title ?? '');
      setBody(category === 'notes' ? (record.record_data?.body ?? '') : (record.record_data?.note ?? ''));
      setRating(record.record_data?.rating == null ? '' : String(record.record_data.rating));
      setRaw(JSON.stringify(record.record_data ?? {}, null, 2));
      setMessage(record.deleted_at
        ? 'Registro excluído logicamente. Não pode ser editado.'
        : `Revisão ${record.revision} carregada. Confira os dados antes de editar.`);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function commit(operation) {
    if (!base) return;
    setBusy(true);
    setMessage('');
    try {
      const recordData = JSON.parse(raw);
      if (!recordData || typeof recordData !== 'object' || Array.isArray(recordData)) {
        throw new Error('JSON deve ser um objeto.');
      }
      const edited = operation === 'delete'
        ? 'delete'
        : category === 'notes'
          ? { title, body, record_data: { ...recordData, title, body } }
          : {
            title,
            note: body,
            rating: rating === '' ? null : Number(rating),
            record_data: {
              ...recordData,
              title,
              note: body,
              rating: rating === '' ? null : Number(rating),
            },
          };
      const result = await commitConditionalOperation({
        client: supabase,
        userId,
        category,
        base,
        operation: edited,
        confirmation: operation === 'delete' ? 'EXCLUIR' : 'SALVAR',
      });
      if (result.status === 'conflict') {
        setBase(null);
        setMessage('Conflito: o registro mudou na nuvem. Consulte-o novamente antes de decidir. Nada foi sobrescrito.');
      } else {
        setBase(null);
        setConfirmDelete(false);
        setMessage('Operação aplicada. Consulte novamente para verificar a nova revisão.');
      }
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <details className="nexo-account-revision">
      <summary>Revisar edição na nuvem (beta)</summary>
      <p>Operação manual para registros já enviados. Não sincroniza o navegador e não substitui dados locais.</p>
      <label>
        Categoria
        <select value={category} onChange={(event) => { setCategory(event.target.value); setBase(null); }}>
          <option value="notes">Notas</option>
          <option value="sessions">Foco</option>
        </select>
      </label>
      <label>
        ID do registro
        <input value={id} onChange={(event) => { setId(event.target.value); setBase(null); }} placeholder="ID do registro" />
      </label>
      <button type="button" disabled={busy || !id.trim()} onClick={load}>Consultar versão remota</button>
      {base && !base.deleted_at && (
        <div>
          <p>Versão remota: {base.revision} · {base.updated_at || 'Data indisponível'}</p>
          <label>
            Título
            <input value={title} maxLength={category === 'notes' ? 120 : 500} onChange={(event) => setTitle(event.target.value)} />
          </label>
          <label>
            {category === 'notes' ? 'Conteúdo' : 'Observação'}
            <textarea value={body} onChange={(event) => setBody(event.target.value)} />
          </label>
          {category === 'sessions' && (
            <label>
              Avaliação (1 a 5, opcional)
              <input type="number" min="1" max="5" value={rating} onChange={(event) => setRating(event.target.value)} />
            </label>
          )}
          <label>
            Dados do registro (JSON)
            <textarea rows={5} value={raw} onChange={(event) => setRaw(event.target.value)} />
          </label>
          <button type="button" disabled={busy} onClick={() => commit('update')}>Confirmar edição remota</button>
          <button type="button" disabled={busy} onClick={() => setConfirmDelete((value) => !value)}>Excluir registro remoto…</button>
          {confirmDelete && (
            <div>
              <p>Exclusão lógica: o registro ficará marcado como excluído na nuvem. Seus dados locais não serão alterados.</p>
              <button type="button" disabled={busy} onClick={() => commit('delete')}>Confirmar exclusão remota</button>
            </div>
          )}
        </div>
      )}
      {message && <p role="status">{message}</p>}
    </details>
  );
}
