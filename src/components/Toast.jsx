import React, { useEffect } from 'react';
import { X } from '@phosphor-icons/react';

export default function Toast({ notice, onDismiss }) {
  useEffect(() => {
    if (!notice) return undefined;

    const timeout = setTimeout(onDismiss, 4000);
    return () => clearTimeout(timeout);
  }, [notice, onDismiss]);

  if (!notice) return null;
  return (
    <div className="toast" role="status" onClick={onDismiss}>
      {notice} <X size={15} />
    </div>
  );
}
