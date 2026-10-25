import React, { useState } from 'react';
import { supabase } from '../lib/supabaseClient.js';
import { getImportPreview, importToAccount } from '../lib/localAccountImport.js';

export default function AccountLocalImport({ userId }) {
  const [preview, setPreview] = useState(null);
  const [selected, setSelected] = useState([]);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  function refresh() {
    const items = getImportPreview(window.localStorage, userId);
    setPreview(items);
    setSelected([]);
    setConsent(false);
    setMessage('');
  }

  async function runImport() {
    if (!consent || !selected.length || busy) return;
    setBusy(true);
    setMessage('');
    try {
      const results = await importToAccount({
        client: supabase,
        userId,
        storage: window.localStorage,
        selectedKeys: selected,
      });
      const importedCount = results.filter((result) => result.status === 'imported').length;
      const existingCount = results.filter((result) => result.status === 'exists').length;
      setMessage(`${importedCount} categoria(s) importada(s); ${existingCount} ja existente(s) na conta. Os dados deste navegador foram preservados.`);
      setConsent(false);
      setSelected([]);
    } catch (error) {
      setMessage(`Importacao interrompida: ${error.message}. As categorias concluidas permanecem na conta, e os dados locais nao foram alterados.`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="nexo-account-import" aria-label="Importar dados locais">
      <h3>Associar meus dados a esta conta</h3>
      <p>Esta etapa copia somente os registros locais desta conta (nao os dados de visitante). Nao ativa sincronizacao continua e nao substitui dados ja importados. Faca backup antes de continuar.</p>
      <p>Vagas criadas por voce continuam contando aqui mesmo quando ja foram compartilhadas. A publicacao comunitaria tambem e registrada separadamente no mural do Supabase.</p>
      <button type="button" onClick={refresh} disabled={busy}>Examinar dados deste navegador</button>
      {preview && (
        <>
          <div className="nexo-account-import-list">
            {preview.map((item) => (
              <label key={item.key} className="nexo-account-import-option">
                <input
                  type="checkbox"
                  disabled={busy || !item.available || item.oversized || item.count === 0}
                  checked={selected.includes(item.key)}
                  onChange={(event) => setSelected((previous) => (
                    event.target.checked
                      ? [...previous, item.key]
                      : previous.filter((key) => key !== item.key)
                  ))}
                />
                <span>
                  {item.label} — {item.count} registro(s)
                  {item.oversized ? ' (acima do limite de 350 KB)' : ''}
                  {item.error ? ` (${item.error})` : ''}
                </span>
              </label>
            ))}
          </div>
          <label className="nexo-account-import-option">
            <input type="checkbox" checked={consent} disabled={busy} onChange={(event) => setConsent(event.target.checked)} />
            <span>Autorizo copiar as categorias selecionadas para minha conta Supabase. Entendo que ainda nao ha sincronizacao ou restauracao automatica.</span>
          </label>
          <button type="button" disabled={busy || !consent || !selected.length} onClick={runImport}>
            {busy ? 'Importando…' : 'Confirmar copia para minha conta'}
          </button>
        </>
      )}
      {message && <p role="status">{message}</p>}
    </section>
  );
}
