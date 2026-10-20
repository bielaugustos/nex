import React from 'react';
import { getStorageIssue, subscribeStorageIssue } from '../lib/storageHealth.js';

export default function StorageWarning() {
  const issue = React.useSyncExternalStore(
    subscribeStorageIssue,
    getStorageIssue,
    getStorageIssue,
  );

  if (!issue) return null;

  return (
    <div role="alert" className="nexo-storage-warning">
      <strong>Não foi possível garantir o armazenamento dos dados.</strong>
      <span>
        {' '}
        {issue.reason === 'read'
          ? 'Um registro local está ilegível.'
          : 'O navegador recusou uma gravação.'}{' '}
        Evite recarregar ou fechar esta página. Verifique o armazenamento e tente
        exportar um backup em Notas → Seus dados.
      </span>
    </div>
  );
}
