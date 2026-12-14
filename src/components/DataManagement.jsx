import React from 'react';
import { readImportHistory, recordImport } from '../lib/importHistory.js';
import { reconcileReadingLibrary } from '../lib/readingReconcile.js';
import { auditData } from '../lib/dataQuality.js';
const auditLabels = { unreadable: 'coleção ilegível', 'invalid-record': 'registro inválido', 'invalid-id': 'ID ausente ou duplicado', 'incomplete-task': 'tarefa incompleta', 'invalid-date': 'data inválida', overdue: 'tarefas atrasadas', 'reading-range': 'páginas fora do intervalo', 'reading-divergence': 'divergências de leitura', 'orphan-session': 'sessões com vínculo ausente', 'unlinked-session': 'sessões sem vínculo (opcional)' };
import { buildBackup, clearNexoData, MAX_BACKUP_BYTES, importPlanItems, previewPlanImport, restoreBackup, serializeBackup, validateBackup } from '../lib/backup.js';
import { currentStorageScope, scopedStorage } from '../lib/accountStorage32_3_3.js';

export default function DataManagement({ onOpenAnalytics } = {}) {
  const [history, setHistory] = React.useState(null);
  const [audit, setAudit] = React.useState(null);
  const [message, setMessage] = React.useState('');
  const [pending, setPending] = React.useState(null);
  const [selected, setSelected] = React.useState([]);
  const fileRef = React.useRef(null);
  const planFileRef = React.useRef(null);
  const mounted = React.useRef(true);
  React.useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  const exportData = () => {
    try {
      const content = serializeBackup(buildBackup());
      const url = URL.createObjectURL(new Blob([content], { type: 'application/json' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = `nexo-backup-${new Date().toISOString().slice(0, 10)}.json`;
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setMessage('Backup exportado.');
    } catch (error) {
      setMessage(`Não foi possível exportar: ${error.message}`);
    }
  };

  const importData = async (event, incremental = false) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setPending(null);
    setSelected([]);
    const scope = currentStorageScope();
    const stillCurrent = () => mounted.current && currentStorageScope() === scope;
    try {
      if (file.size > MAX_BACKUP_BYTES) throw new Error('Arquivo muito grande (limite: 5 MB).');
      const backup = JSON.parse(await file.text());
      if (!stillCurrent()) throw new Error('A conta mudou durante a importação. Selecione o arquivo novamente.');
      validateBackup(backup);
      if (incremental) {
        const store = scopedStorage(localStorage, scope);
        const preview = previewPlanImport(backup, store);
        setSelected([]);
        setPending({ backup, preview, scope });
        return;
      }
      if (!window.confirm('Importar backup? Os dados presentes no arquivo substituirão os registros correspondentes neste dispositivo. Faça uma exportação antes de continuar.')) return;
      if (!stillCurrent()) throw new Error('A conta mudou durante a importação. Selecione o arquivo novamente.');
      const store = scopedStorage(localStorage, scope);
      restoreBackup(backup, store);
      try { recordImport(store,'restore',{collections:Object.keys(backup.data).length}); } catch { setMessage('Backup restaurado, mas histórico não registrado. Reabra o aplicativo.'); return; }
      window.location.reload();
    } catch (error) {
      if (mounted.current) setMessage(`Falha ao importar: ${error.message}`);
    } finally {
      event.target.value = '';
    }
  };

  const applyPlanning = () => {
    if (!pending) return;
    try {
      if (!mounted.current || currentStorageScope() !== pending.scope) throw new Error('A conta mudou. Selecione o arquivo novamente.');
      if (!window.confirm('Confirmar novas tarefas e as mudanças de data selecionadas? Exporte um backup antes de continuar.')) return;
      if (!mounted.current || currentStorageScope() !== pending.scope) throw new Error('A conta mudou.');
      const store = scopedStorage(localStorage, pending.scope);
      const result = importPlanItems(pending.backup, pending.preview, store, selected);
      try { recordImport(store,'planning',{added:result.additions.length,rescheduled:new Set(selected).size,conflicts:result.conflicts.length}); } catch { setPending(null); setMessage('Importação aplicada, mas histórico não registrado. Reabra o aplicativo.'); return; }
      setPending(null);
      if (pending.preview.additions.length || selected.length) window.location.reload();
      else setMessage('Nenhuma alteração. Registros locais preservados.');
    } catch (error) {
      setPending(null);
      setMessage(`Falha ao importar: ${error.message}`);
    }
  };

  const reconcileReading = () => {
    const scope = currentStorageScope();
    try {
      const store = scopedStorage(localStorage, scope);
      const books = JSON.parse(store.getItem('nexo_books-library') ?? '[]');
      const tasks = JSON.parse(store.getItem('nexo_plan-items') ?? '[]');
      const next = reconcileReadingLibrary(books, tasks);
      if (next === books) { setMessage('Nenhum avanço elegível por ID.'); return; }
      const count = next.filter((book,index) => book !== books[index]).length;
      if (!window.confirm(`Atualizar progresso de ${count} livro(s) sem reduzir páginas? Exporte um backup antes.`)) return;
      if (currentStorageScope() !== scope || JSON.stringify(JSON.parse(store.getItem('nexo_books-library') ?? '[]')) !== JSON.stringify(books) || JSON.stringify(JSON.parse(store.getItem('nexo_plan-items') ?? '[]')) !== JSON.stringify(tasks)) throw Error('Dados alterados. Tente novamente.');
      restoreBackup({app:'nexo',version:1,data:{'books-library':next}},store);
      window.location.reload();
    } catch (error) { setMessage(`Falha ao reconciliar leitura: ${error.message}`); }
  };

  const deleteAllData = () => {
    if (!window.confirm('Excluir todos os dados pessoais do NEXO? Vagas da comunidade compartilhadas pelo banco local serão preservadas. Esta ação não pode ser desfeita. Faça um backup antes de continuar.')) return;

    try {
      clearNexoData();
      window.location.reload();
    } catch (error) {
      setMessage(`Não foi possível excluir os dados: ${error.message}`);
    }
  };

  return (
    <section className="diary-data-management" aria-label="Gerenciamento de dados">
      <h3>privacidade e controle</h3>
      <p className="diary-data-description">tudo fica salvo neste navegador, faça um backup antes de trocar de dispositivo ou limpar os dados.</p>
      <div className="session-actions">
        {onOpenAnalytics && <button type="button" className="primary diary-data-button nexo-welcome-start-button nexo-welcome-neobrutalist-button" onClick={onOpenAnalytics}>análise pessoal</button>}
        <button type="button" className="primary diary-data-button nexo-welcome-start-button nexo-welcome-neobrutalist-button" onClick={() => fileRef.current?.click()}>
          restaurar backup json
        </button>
        <button type="button" className="primary diary-data-button nexo-welcome-start-button nexo-welcome-neobrutalist-button diary-data-export" onClick={exportData}>
          exportar json
        </button>
        <button type="button" className="primary diary-data-button nexo-welcome-start-button nexo-welcome-neobrutalist-button diary-data-delete" onClick={deleteAllData}>
          excluir dados pessoais
        </button>
        <button type="button" className="primary diary-data-button nexo-welcome-start-button nexo-welcome-neobrutalist-button" onClick={() => planFileRef.current?.click()}>
          adicionar tarefas json
        </button>
        <button type="button" className="primary diary-data-button nexo-welcome-start-button nexo-welcome-neobrutalist-button" onClick={() => { const scope = currentStorageScope(); setAudit({scope, report: auditData(scopedStorage(localStorage, scope))}); }}>auditar qualidade dos dados</button>
        <button type="button" className="primary diary-data-button nexo-welcome-start-button nexo-welcome-neobrutalist-button" onClick={reconcileReading}>sincronizar progresso de leitura</button>
        <button type="button" className="primary diary-data-button nexo-welcome-start-button nexo-welcome-neobrutalist-button" onClick={() => { try { const scope=currentStorageScope(); setHistory({scope,rows:readImportHistory(scopedStorage(localStorage,scope))}); } catch(error) {setMessage(error.message);} }}>histórico de importações</button>
        <input ref={planFileRef} type="file" accept="application/json,.json" hidden onChange={event => importData(event, true)} aria-label="Selecionar planejamento JSON" />
        <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={event => importData(event)} aria-label="Selecionar backup JSON" />
      </div>
      {history && history.scope===currentStorageScope() && <section aria-label="Histórico de importações"><h4>histórico local</h4><p>Até 50 operações neste dispositivo. Para recuperar dados, restaure um backup exportado anteriormente.</p>{history.rows.length===0 && <p>Nenhuma operação registrada.</p>}{history.rows.map((r,i)=><p key={i}>{r.at} · {r.kind==='planning'?'planejamento':'restauração'} · {r.kind==='planning'?`${r.added??0} novas, ${r.rescheduled??0} datas, ${r.conflicts??0} conflitos`:`${r.collections??0} coleções`}</p>)}<button type="button" className="primary diary-data-button nexo-welcome-start-button nexo-welcome-neobrutalist-button diary-data-export" onClick={()=>setHistory(null)}>fechar histórico</button></section>}
      {audit && audit.scope === currentStorageScope() && (
        <section aria-label="Qualidade dos dados">
          <h4>qualidade dos dados</h4>
          <p>Diagnóstico local de {audit.report.today}. Nenhum registro foi alterado.</p>
          {Object.entries(audit.report.counts).map(([key,count]) => <p key={key}>{key}: {count ?? 'ilegível'}</p>)}
          {Object.entries(auditLabels).map(([code,label]) => {
            const matches = audit.report.issues.filter(issue => issue.code === code);
            return matches.length ? <details key={code}><summary>{label}: {matches.length} · {matches[0].severity === 'error' ? 'erro' : matches[0].severity === 'warning' ? 'atenção' : 'informativo'}</summary><p>{matches.slice(0,50).map(issue => issue.collection + (issue.index == null ? '' : ' #' + (issue.index+1))).join(', ')}{matches.length > 50 ? '…' : ''}</p></details> : null;
          })}
          {!audit.report.issues.length && <p>Nenhuma ocorrência nas regras verificadas.</p>}
          <div className="session-actions"><button type="button" className="primary diary-data-button nexo-welcome-start-button nexo-welcome-neobrutalist-button diary-data-export" onClick={() => setAudit(null)}>fechar diagnóstico</button></div>
        </section>
      )}
      {pending && currentStorageScope() === pending.scope && (
        <section aria-label="Prévia de planejamento" className="diary-data-management">
          <h4>revisar planejamento</h4>
          <p>Novas: {pending.preview.additions.length} · iguais: {pending.preview.unchanged} · conflitos: {pending.preview.conflicts.length}</p>
          <p>Selecione somente as datas que deseja alterar. Os demais campos e tarefas concluídas serão preservados.</p>
          {pending.preview.reschedules.map(change => (
            <label key={change.id} style={{ display: 'block', padding: '8px 0', overflowWrap: 'anywhere' }}>
              <input type="checkbox" checked={selected.includes(change.id)} onChange={event => setSelected(previous => event.target.checked ? [...previous, change.id] : previous.filter(id => id !== change.id))} />
              {' '}{change.title || change.id}: {change.from || 'sem data'} → {change.to}
            </label>
          ))}
          <div className="session-actions">
          <button type="button" className="primary diary-data-button nexo-welcome-start-button nexo-welcome-neobrutalist-button" onClick={applyPlanning}>confirmar importação</button>
          <button type="button" className="primary diary-data-button nexo-welcome-start-button nexo-welcome-neobrutalist-button diary-data-export" onClick={() => { setPending(null); setSelected([]); }}>cancelar</button>
          </div>
        </section>
      )}
      {message && <p className="diary-data-status" role="status">{message}</p>}
    </section>
  );
}
