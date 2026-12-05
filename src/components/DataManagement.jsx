import React from 'react';
import { buildBackup, clearNexoData, MAX_BACKUP_BYTES, restoreBackup, serializeBackup, validateBackup } from '../lib/backup.js';
import { currentStorageScope, scopedStorage } from '../lib/accountStorage32_3_3.js';

export default function DataManagement() {
  const [message, setMessage] = React.useState('');
  const fileRef = React.useRef(null);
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

  const importData = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const scope = currentStorageScope();
    const stillCurrent = () => mounted.current && currentStorageScope() === scope;
    try {
      if (file.size > MAX_BACKUP_BYTES) throw new Error('Arquivo muito grande (limite: 5 MB).');
      const backup = JSON.parse(await file.text());
      if (!stillCurrent()) throw new Error('A conta mudou durante a importação. Selecione o arquivo novamente.');
      validateBackup(backup);
      if (!window.confirm('Importar backup? Os dados presentes no arquivo substituirão os registros correspondentes neste dispositivo. Faça uma exportação antes de continuar.')) return;
      if (!stillCurrent()) throw new Error('A conta mudou durante a importação. Selecione o arquivo novamente.');
      restoreBackup(backup, scopedStorage(localStorage, scope));
      window.location.reload();
    } catch (error) {
      if (mounted.current) setMessage(`Falha ao importar: ${error.message}`);
    } finally {
      event.target.value = '';
    }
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
        <button type="button" className="primary diary-data-button nexo-welcome-start-button nexo-welcome-neobrutalist-button" onClick={() => fileRef.current?.click()}>
          importar json
        </button>
        <button type="button" className="primary diary-data-button nexo-welcome-start-button nexo-welcome-neobrutalist-button diary-data-export" onClick={exportData}>
          exportar json
        </button>
        <button type="button" className="primary diary-data-button nexo-welcome-start-button nexo-welcome-neobrutalist-button diary-data-delete" onClick={deleteAllData}>
          excluir dados pessoais
        </button>
        <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={importData} aria-label="Selecionar backup JSON" />
      </div>
      {message && <p className="diary-data-status" role="status">{message}</p>}
    </section>
  );
}
