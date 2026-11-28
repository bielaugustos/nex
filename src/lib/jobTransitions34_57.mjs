export function publicTransition34_57(job, remote, { setVisibility } = {}) {
  if (!job?.id || !remote?.id) throw new Error('Identificadores ausentes.');
  if (job.publicPostId && job.publicPostId !== remote.id) {
    throw new Error('Publicação remota divergente.');
  }
  if (typeof setVisibility !== 'function') {
    throw new Error('Atualizador de visibilidade ausente.');
  }
  if (!['published', 'draft'].includes(remote.visibility)) {
    throw new Error('Estado remoto não confirmado.');
  }
  const visible = remote.visibility === 'published'
    && (remote.moderationStatus === undefined || remote.moderationStatus === 'approved');
  return {
    ...setVisibility(job, visible),
    publicPostId: remote.id,
    communityVisible: visible,
    communityPublishState: visible ? 'published' : 'pending',
  };
}

export function withdrawnTransition34_57(job, { setVisibility } = {}) {
  if (!job?.publicPostId) throw new Error('Vínculo público ausente.');
  if (typeof setVisibility !== 'function') {
    throw new Error('Atualizador de visibilidade ausente.');
  }
  return {
    ...setVisibility(job, false),
    communityVisible: false,
    communityPublishState: 'archived',
  };
}

export function replaceLocalJob34_57(rows, updated) {
  if (!Array.isArray(rows) || !updated?.id) throw new Error('Lista ou vaga inválida.');
  let replaced = false;
  const next = rows.map((row) => {
    if (row?.id !== updated.id) return row;
    replaced = true;
    if (row.publicPostId && updated.publicPostId !== row.publicPostId) {
      throw new Error('Vínculo não pode ser substituído.');
    }
    return { ...row, ...updated };
  });
  if (!replaced) throw new Error('Vaga original não encontrada; recarregue.');
  return next;
}

// Preserve the current record when a stale async response carries a different
// remote identity; React state updaters must not throw in that case.
export function safelyReplaceLocalJob34_97(rows, updated) {
  if (!Array.isArray(rows) || !updated?.id) return rows;
  return rows.map((row) => {
    if (row?.id !== updated.id) return row;
    if (row.publicPostId && updated.publicPostId !== row.publicPostId) return row;
    return { ...row, ...updated };
  });
}

export const safelyReplacelocalJob34_97 = safelyReplaceLocalJob34_97;
