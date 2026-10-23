export async function saveJob34_55({ original, values, edit, publish }) {
  if (!original || typeof edit !== 'function') throw new Error('Edição inválida.');
  const updated = edit(original, values);
  if (!original.publicPostId) {
    return {
      job: updated,
      remote: false,
      message: 'Oportunidade atualizada localmente.',
    };
  }
  if (updated.id !== original.id || updated.publicPostId !== original.publicPostId) {
    throw new Error('Identidade da vaga alterada.');
  }
  if (typeof publish !== 'function') throw new Error('Serviço de publicação indisponível.');
  const remote = await publish(updated);
  if (!remote?.id || remote.id !== original.publicPostId) {
    throw new Error('O Supabase não confirmou o anúncio original.');
  }
  const visible = remote.visibility === 'published' && remote.moderationStatus === 'approved';
  return {
    job: {
      ...updated,
      communityVisible: visible,
      communityPublishState: visible ? 'published' : 'pending',
    },
    remote: true,
    message: visible
      ? 'Vaga atualizada na comunidade.'
      : 'Alteração enviada para análise. A vaga deixa o feed público até aprovação.',
  };
}
