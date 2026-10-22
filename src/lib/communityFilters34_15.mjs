const LABELS = ['Tecnologia', 'Logística', 'Operações', 'Administração', 'Outros'];
const WORDS = [
  ['Tecnologia', /\b(front[ -]?end|back[ -]?end|desenvolvedor|programador|software|javascript|react|ti|dados|devops)\b/i],
  ['Logística', /\b(log[ií]stic[ao]|estoque|armaz[eé]m|expedi[cç][aã]o|transporte)\b/i],
  ['Operações', /\b(operador|opera[cç][oõ]es|produção|manuten[cç][aã]o)\b/i],
  ['Administração', /\b(administrativ[ao]|administr[aã]o|financeiro|cont[aá]bil|rh)\b/i],
];

export function inferPublicCategory34_15(post) {
  const value = [post?.title, post?.description].filter(Boolean).join(' ');
  return WORDS.find(([, expression]) => expression.test(value))?.[0] ?? 'Outros';
}

export function normalizeCommunityFilter34_15(value) {
  return LABELS.includes(value) ? value : 'Todas';
}

export function sortCommunityJobs34_15(rows) {
  const original = Array.isArray(rows) ? rows : [];
  const remotes = original
    .filter((row) => row?.publicReadOnly)
    .sort((a, b) => {
      const aPublished = Date.parse(a.publishedAt || '') || 0;
      const bPublished = Date.parse(b.publishedAt || '') || 0;
      return bPublished - aPublished || String(a.id).localeCompare(String(b.id));
    });
  let next = 0;
  return original.map((row) => (row?.publicReadOnly ? remotes[next++] : row));
}
