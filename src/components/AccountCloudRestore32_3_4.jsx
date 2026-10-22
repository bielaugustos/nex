import React, { useState } from 'react';
import { supabase } from '../lib/supabaseClient.js';
import { fetchCloudSnapshots, restoreSelectedCategories } from '../lib/accountCloudRestore32_3_4.js';

export default function AccountCloudRestore({ userId }) {
  const [items, setItems] = useState(null);
  const [selected, setSelected] = useState([]);
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function preview() {
    setBusy(true);
    setMessage('');
    setSelected([]);
    setAgreed(false);
    try {
      setItems(await fetchCloudSnapshots({ client: supabase, userId, storage: localStorage }));
    } catch (error) {
      setItems(null);
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function restore() {
    if (!agreed || !selected.length || busy) return;
    setBusy(true);
    setMessage('');
    try {
      const count = await restoreSelectedCategories({
        client: supabase,
        userId,
        storage: localStorage,
        items,
        keys: selected,
      });
      setMessage(`${count} categoria(s) recuperada(s). Recarregue a página para atualizar as telas.`);
      setSelected([]);
      setAgreed(false);
      setItems(null);
    } catch (error) {
      setMessage(`Recuperação não realizada: ${error.message}`);
    } finally {
      setBusy(false);
    }
  }

  const statusLabel = {
    ready: 'Disponível',
    conflict: 'Já existem dados locais: preservados',
    absent: 'Sem cópia',
    invalid: 'Formato não reconhecido',
  };

  return (
    <section className="nexo-account-import" aria-label="Recuperar dados da nuvem">
      <h3>Recuperar dados da minha conta</h3>
      <p>Recuperação manual de cópias anteriores. Categorias que já possuem dados locais não serão substituídas nem mescladas.</p>
      <button type="button" disabled={busy} onClick={preview}>Verificar cópias na nuvem</button>
      {items && (
        <>
          <div className="nexo-account-import-list">
            {items.map((item) => (
              <label key={item.key} className="nexo-account-import-option">
                <input
                  type="checkbox"
                  disabled={busy || item.status !== 'ready'}
                  checked={selected.includes(item.key)}
                  onChange={(event) => setSelected((previous) => (
                    event.target.checked
                      ? [...previous, item.key]
                      : previous.filter((key) => key !== item.key)
                  ))}
                />
                <span>{item.label} — {item.count} registro(s) — {statusLabel[item.status]}</span>
              </label>
            ))}
          </div>
          <label className="nexo-account-import-option">
            <input type="checkbox" checked={agreed} disabled={busy} onChange={(event) => setAgreed(event.target.checked)} />
            <span>Confirmo a restauração das categorias selecionadas no armazenamento deste dispositivo, sem mesclagem.</span>
          </label>
          <button type="button" disabled={busy || !agreed || !selected.length} onClick={restore}>
            {busy ? 'Recuperando…' : 'Recuperar categorias selecionadas'}
          </button>
        </>
      )}
      {message && <p role="status">{message}</p>}
    </section>
  );
}
