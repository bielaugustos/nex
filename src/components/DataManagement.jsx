import React from 'react';
import {
  CloudArrowUp, DownloadSimple, Trash, UploadSimple, Sparkle,
} from '@phosphor-icons/react';
import { buildBackup, clearNexoData, restoreBackup } from '../lib/backup.js';

export default function DataManagement() {
  const [message, setMessage] = React.useState('');
  const fileRef = React.useRef(null);

  const exportData = () => {
    try {
      const content = JSON.stringify(buildBackup(), null, 2);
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

    try {
      if (file.size > 5_000_000) throw new Error('Arquivo muito grande (limite: 5 MB).');
      const backup = JSON.parse(await file.text());
      if (!window.confirm('Importar backup? Os dados presentes no arquivo substituirão os registros correspondentes neste dispositivo. Faça uma exportação antes de continuar.')) return;
      restoreBackup(backup);
      window.location.reload();
    } catch (error) {
      setMessage(`Falha ao importar: ${error.message}`);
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
      <svg
        className="diary-data-doodle"
        viewBox="0 0 24 24"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <rect x="5" y="11" width="14" height="10" rx="3" />
        <path d="M8 11V7a4 4 0 0 1 8 0v4" />
        <path d="M4 4l2 2" />
        <path d="M20 4l-2 2" />
      </svg>
      <div className="diary-data-heading">
        <div className="diary-data-icon" aria-hidden="true">
          <CloudArrowUp size={22} weight="duotone" />
        </div>
        <div>
          <span className="diary-data-eyebrow">PRIVACIDADE E CONTROLE</span>
          <h3>Seus dados</h3>
        </div>
        <Sparkle className="diary-data-sparkle" size={17} weight="fill" aria-hidden="true" />
      </div>
      <p className="diary-data-description">Tudo fica salvo neste navegador. Faça um backup antes de trocar de dispositivo ou limpar os dados.</p>
      <div className="session-actions">
        <button type="button" className="primary diary-data-button nexo-welcome-start-button nexo-welcome-neobrutalist-button diary-data-export" onClick={exportData}>
          Exportar JSON
          <span className="nexo-welcome-neobrutalist-icon nexo-welcome-neobrutalist-icon-small">
            <DownloadSimple size={13} aria-hidden="true" />
          </span>
        </button>
        <button type="button" className="primary diary-data-button nexo-welcome-start-button nexo-welcome-neobrutalist-button" onClick={() => fileRef.current?.click()}>
          Importar JSON
          <span className="nexo-welcome-neobrutalist-icon nexo-welcome-neobrutalist-icon-small">
            <UploadSimple size={13} aria-hidden="true" />
          </span>
        </button>
        <button type="button" className="primary diary-data-button nexo-welcome-start-button nexo-welcome-neobrutalist-button diary-data-delete" onClick={deleteAllData}>
          Excluir dados pessoais
          <span className="nexo-welcome-neobrutalist-icon nexo-welcome-neobrutalist-icon-small">
            <Trash size={13} aria-hidden="true" />
          </span>
        </button>
        <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={importData} aria-label="Selecionar backup JSON" />
      </div>
      {message && <p className="diary-data-status" role="status">{message}</p>}
    </section>
  );
}
