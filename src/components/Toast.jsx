import React from 'react';
import { X } from '@phosphor-icons/react';

export default function Toast({ notice, onDismiss }) {
  if (!notice) return null;
  return (
    <div className="toast" role="status" onClick={onDismiss}>
      {notice} <X size={15} />
    </div>
  );
}
