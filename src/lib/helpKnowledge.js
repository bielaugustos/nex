/**
 * Documentação essencial do NexAssistant.
 *
 * Os textos são orientados a ações que o usuário pode executar no app:
 * criar, editar, remover, alterar e consultar informações.
 */

export const CATEGORY_LABELS = {
  focos: 'Focos',
  ciclos: 'Ciclos',
  regras: 'Regras',
  notas: 'Notas',
  vagas: 'Vagas',
  links: 'Links',
  carreira: 'Carreira',
  flashcards: 'Flashcards',
  config: 'Configurações',
  geral: 'Geral',
};

export const CATEGORY_ICONS = {
  focos: 'target',
  ciclos: 'arrows-clockwise',
  regras: 'gear',
  notas: 'note',
  vagas: 'briefcase',
  links: 'link',
  carreira: 'chart-line-up',
  flashcards: 'cards',
  config: 'wrench',
  geral: 'lightbulb',
};

export const ALL_CATEGORIES = [
  'focos', 'ciclos', 'vagas', 'regras', 'links', 'carreira',
  'notas', 'config',
];

const doc = ({
  id,
  title,
  category,
  prompts = [],
  keywords = [],
  answer,
  tip = '',
  featured = false,
}) => ({
  id,
  title,
  prompts,
  keywords,
  answer,
  sources: [],
  category,
  ...(tip ? { tip } : {}),
  ...(featured ? { featured: true } : {}),
});

export const HELP_DOCS = [
  doc({
    id: 'foco-iniciar',
    title: 'Iniciar um foco',
    category: 'focos',
    prompts: ['como iniciar um foco', 'como começar uma sessão', 'onde fica o timer'],
    keywords: ['foco', 'sessão', 'timer', 'iniciar', 'começar', 'duração'],
    answer: [
      'Abra a tab Foco.',
      'Escolha o modo, a atividade e a duração.',
      'Toque em iniciar para começar a sessão.',
    ],
    tip: 'Escolha uma atividade para identificar a sessão no histórico.',
    featured: true,
  }),
  doc({
    id: 'foco-pausar-retomar',
    title: 'Pausar, retomar ou reiniciar um foco',
    category: 'focos',
    prompts: ['como pausar o foco', 'como retomar o timer', 'como reiniciar uma sessão'],
    keywords: ['foco', 'pausar', 'retomar', 'reiniciar', 'timer', 'sessão'],
    answer: [
      'Durante o foco, use pausar para interromper a contagem.',
      'Use retomar para continuar do mesmo ponto.',
      'Use reiniciar para zerar o timer e começar novamente.',
    ],
  }),
  doc({
    id: 'foco-ajustar',
    title: 'Criar e alterar atividades e modos',
    category: 'focos',
    prompts: ['como criar uma atividade', 'como editar um modo', 'como ajustar meus focos'],
    keywords: ['atividade', 'modo', 'criar', 'editar', 'alterar', 'cor', 'ícone', 'duração'],
    answer: [
      'Abra a engrenagem de ajustes na tab Foco.',
      'Crie ou selecione uma atividade e defina nome e cor.',
      'Edite os modos para alterar duração, cor ou ícone.',
      'Salve as alterações para usar a nova configuração.',
    ],
  }),
  doc({
    id: 'ciclos-gerenciar',
    title: 'Criar e alterar ciclos',
    category: 'ciclos',
    prompts: ['como criar um ciclo', 'como alterar uma rotina', 'como configurar pausas'],
    keywords: ['ciclo', 'rotina', 'pomodoro', 'criar', 'editar', 'alterar', 'pausa', 'descanso'],
    answer: [
      'Abra a área de ciclos na tab Foco.',
      'Escolha uma rotina existente ou crie uma nova.',
      'Defina o tempo de foco, as pausas e a quantidade de repetições.',
      'Salve e selecione a rotina para iniciar o ciclo.',
    ],
    featured: true,
  }),
  doc({
    id: 'regras-criar-editar',
    title: 'Criar e editar regras',
    category: 'regras',
    prompts: ['como criar uma regra', 'como editar um hábito', 'como ativar uma regra'],
    keywords: ['regra', 'hábito', 'criar', 'editar', 'ativar', 'desativar', 'gatilho', 'ação'],
    answer: [
      'Abra a tab Regras e toque em nova regra.',
      'Escolha quando a regra deve ser executada.',
      'Defina a ação, a categoria e os demais campos.',
      'Salve. Depois, use editar para alterar a regra ou o controle de ativação para pausá-la.',
    ],
    featured: true,
  }),
  doc({
    id: 'regras-remover',
    title: 'Remover uma regra',
    category: 'regras',
    prompts: ['como excluir uma regra', 'como apagar um hábito', 'quero remover uma regra'],
    keywords: ['regra', 'hábito', 'excluir', 'apagar', 'remover', 'deletar'],
    answer: [
      'Abra a tab Regras.',
      'Localize a regra que deseja remover.',
      'Abra as ações da regra e escolha excluir.',
      'Confirme a remoção.',
    ],
  }),
  doc({
    id: 'notas-criar',
    title: 'Criar uma nota',
    category: 'notas',
    prompts: ['como criar uma nota', 'onde escrever uma anotação', 'como registrar uma reflexão'],
    keywords: ['nota', 'anotação', 'criar', 'texto', 'reflexão', 'diário'],
    answer: [
      'Abra a tab Notas.',
      'Escolha a área de notas ou o dia desejado.',
      'Digite o conteúdo da anotação.',
      'Salve para manter o registro no diário.',
    ],
  }),
  doc({
    id: 'notas-editar-sessao',
    title: 'Editar uma sessão ou nota',
    category: 'notas',
    prompts: ['como editar uma sessão', 'como corrigir um registro', 'como alterar uma nota'],
    keywords: ['sessão', 'nota', 'editar', 'alterar', 'corrigir', 'registro', 'diário'],
    answer: [
      'Abra o registro na tab Notas.',
      'Toque em editar.',
      'Altere os campos necessários.',
      'Salve para atualizar o registro.',
    ],
    featured: true,
  }),
  doc({
    id: 'notas-remover-sessao',
    title: 'Remover uma sessão ou nota',
    category: 'notas',
    prompts: ['como apagar uma sessão', 'como excluir uma nota', 'como remover um registro'],
    keywords: ['sessão', 'nota', 'apagar', 'excluir', 'remover', 'registro'],
    answer: [
      'Abra a tab Notas e localize o registro.',
      'Abra as ações do item e escolha excluir.',
      'Confirme para remover o registro do diário.',
    ],
  }),
  doc({
    id: 'vagas-buscar-salvar',
    title: 'Buscar e salvar uma vaga',
    category: 'vagas',
    prompts: ['como buscar uma vaga', 'como salvar uma oportunidade', 'onde encontrar empregos'],
    keywords: ['vaga', 'emprego', 'buscar', 'filtro', 'salvar', 'oportunidade', 'candidatura'],
    answer: [
      'Abra a tab Vagas.',
      'Pesquise por cargo, empresa ou palavra-chave.',
      'Use os filtros para reduzir os resultados.',
      'Abra a vaga e escolha salvar ou acompanhar.',
    ],
    featured: true,
  }),
  doc({
    id: 'vagas-editar-remover',
    title: 'Alterar ou remover uma candidatura',
    category: 'vagas',
    prompts: ['como editar uma vaga salva', 'como mudar a etapa', 'como excluir uma candidatura'],
    keywords: ['vaga', 'candidatura', 'editar', 'alterar', 'etapa', 'excluir', 'remover'],
    answer: [
      'Abra suas vagas salvas na tab Vagas.',
      'Selecione a candidatura desejada.',
      'Edite a etapa, observações ou demais informações.',
      'Use excluir quando não quiser mais acompanhar a candidatura.',
    ],
  }),
  doc({
    id: 'carreira-perfil',
    title: 'Criar e editar o perfil profissional',
    category: 'carreira',
    prompts: ['como criar meu perfil', 'onde editar minhas habilidades', 'como alterar minha experiência'],
    keywords: ['carreira', 'perfil', 'profissional', 'habilidades', 'experiência', 'editar', 'alterar'],
    answer: [
      'Abra a área de carreira dentro da tab Vagas.',
      'Preencha seu perfil profissional.',
      'Adicione ou remova habilidades, experiências e preferências.',
      'Salve para atualizar as informações usadas nas oportunidades.',
    ],
  }),
  doc({
    id: 'flashcards-estudar',
    title: 'Criar e estudar flashcards',
    category: 'flashcards',
    prompts: ['como criar um flashcard', 'como estudar flashcards', 'onde revisar meus cartões'],
    keywords: ['flashcard', 'flashcards', 'cartão', 'cartões', 'criar', 'editar', 'estudar', 'revisar'],
    answer: [
      'Abra a área de flashcards na tab Regras.',
      'Crie um cartão com pergunta e resposta.',
      'Salve o cartão para incluí-lo na coleção de estudos.',
      'Abra a sessão de estudo para revisar os cartões e acompanhar seu resultado.',
    ],
  }),
  doc({
    id: 'links-criar-editar',
    title: 'Criar e editar um link',
    category: 'links',
    prompts: ['como salvar um link', 'como editar um link', 'como adicionar uma página'],
    keywords: ['link', 'site', 'url', 'criar', 'salvar', 'editar', 'alterar', 'nota', 'tag'],
    answer: [
      'Abra a tab Links e toque em adicionar.',
      'Cole a URL e preencha título, tags ou nota, se quiser.',
      'Salve o link.',
      'Abra o item novamente para editar suas informações.',
    ],
    featured: true,
  }),
  doc({
    id: 'links-organizar',
    title: 'Criar e organizar coleções',
    category: 'links',
    prompts: ['como criar uma coleção', 'como criar uma colecao', 'como mover um link', 'como renomear uma pasta'],
    keywords: ['link', 'coleção', 'colecao', 'pasta', 'criar', 'mover', 'renomear', 'organizar'],
    answer: [
      'Na tab Links, crie uma coleção e dê um nome a ela.',
      'Mova os links para a coleção desejada.',
      'Use as ações da coleção para renomear ou arquivar.',
    ],
  }),
  doc({
    id: 'links-remover-restaurar',
    title: 'Excluir, restaurar e favoritar links',
    category: 'links',
    prompts: ['como excluir um link', 'como recuperar um link', 'como favoritar'],
    keywords: ['link', 'excluir', 'apagar', 'restaurar', 'lixeira', 'favorito', 'remover'],
    answer: [
      'Use o botão de favorito para destacar um link.',
      'Use excluir para enviá-lo à lixeira.',
      'Abra a lixeira para restaurar o item ou removê-lo definitivamente.',
    ],
  }),
  doc({
    id: 'config-backup',
    title: 'Exportar e importar dados',
    category: 'config',
    prompts: ['como fazer backup', 'como exportar meus dados', 'como importar um backup'],
    keywords: ['backup', 'exportar', 'importar', 'restaurar', 'dados', 'json'],
    answer: [
      'Abra os ajustes e entre em gerenciamento de dados.',
      'Escolha exportar para baixar um backup dos dados locais.',
      'Para restaurar, escolha importar e selecione um arquivo JSON válido.',
      'Confirme a importação depois de revisar o arquivo.',
    ],
    featured: true,
  }),
  doc({
    id: 'config-remover-dados',
    title: 'Remover os dados locais',
    category: 'config',
    prompts: ['como apagar meus dados', 'como limpar o app', 'como remover tudo'],
    keywords: ['dados', 'limpar', 'apagar', 'remover', 'local', 'armazenamento'],
    answer: [
      'Antes de limpar, exporte um backup se quiser manter seus registros.',
      'Abra os ajustes e entre em gerenciamento de dados.',
      'Escolha limpar os dados locais.',
      'Confirme somente se quiser remover os registros deste espaço.',
    ],
  }),
];

export function searchDocs(query) {
  const raw = query.trim();
  if (raw.length < 2) return [];

  const terms = raw.toLowerCase().split(/\s+/);
  const scored = HELP_DOCS.map((item) => {
    const docText = [
      item.title,
      ...item.prompts,
      ...item.keywords,
      ...item.answer,
      CATEGORY_LABELS[item.category] || '',
    ].join(' ').toLowerCase();
    let score = 0;
    for (const term of terms) {
      if (item.title.toLowerCase().includes(term)) score += 10;
      if (item.keywords.some((keyword) => keyword.toLowerCase().includes(term))) score += 6;
      if (item.prompts.some((prompt) => prompt.toLowerCase().includes(term))) score += 4;
      if (docText.includes(term)) score += 1;
    }
    return { doc: item, score };
  });

  return scored
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .map(({ doc: item }) => item);
}

export function getByCategory(category) {
  return HELP_DOCS.filter((item) => item.category === category);
}

export function getFeatured() {
  return HELP_DOCS.filter((item) => item.featured === true);
}

export function getGuides() {
  return HELP_DOCS.filter((item) => !item.featured);
}

export function getTips() {
  return [];
}
