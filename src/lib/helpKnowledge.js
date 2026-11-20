/**
 * Base de conhecimento do NexAssistant.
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
  'focos', 'ciclos', 'regras', 'notas', 'vagas', 'links',
  'carreira', 'flashcards', 'config', 'geral',
];

const doc = ({
  id,
  title,
  category,
  prompts,
  keywords,
  answer,
  sources,
  tip = '',
  featured = false,
}) => ({
  id,
  title,
  prompts,
  keywords,
  answer,
  sources,
  category,
  ...(tip ? { tip } : {}),
  ...(featured ? { featured: true } : {}),
});

export const HELP_DOCS = [
  doc({
    id: 'foco-iniciar',
    title: 'Iniciar um foco',
    category: 'focos',
    prompts: [
      'como iniciar um foco',
      'quero começar o timer',
      'como iniciar uma sessão',
      'adicionar nova sessão de foco',
      'onde fica o botão de foco',
    ],
    keywords: ['foco', 'sessao', 'timer', 'iniciar', 'começar', 'comecar', 'tempo', 'concentracao', 'concentração'],
    answer: [
      'Na tab Foco, escolha o modo, a atividade e a duração desejada antes de iniciar.',
      'Toque no botão de iniciar para começar o timer. O estado do foco é salvo localmente para continuar disponível mesmo sem conexão.',
    ],
    sources: [{
      id: 'focus-start',
      file: 'src/pages/Focus.jsx',
      section: 'startFocusTimer e seleção de foco',
      excerpt: 'A tela de Foco seleciona modo, atividade, cor e duração antes de iniciar o timer persistido.',
      url: '',
    }],
    tip: 'Escolha uma atividade antes de começar para identificar a sessão no histórico.',
    featured: true,
  }),
  doc({
    id: 'foco-pausar-retomar',
    title: 'Pausar e retomar um foco',
    category: 'focos',
    prompts: [
      'como pausar o foco',
      'quero parar o timer por um momento',
      'como retomar uma sessão',
      'pausa conta no foco',
      'o que acontece se eu fechar o app',
    ],
    keywords: ['foco', 'pausar', 'pausa', 'retomar', 'continuar', 'timer', 'sessao', 'sessão', 'tempo'],
    answer: [
      'Durante um foco, use o controle de pausa para interromper o timer sem perder o tempo já contabilizado.',
      'Ao retomar, o Nexo continua a partir do tempo efetivo. O tempo passado enquanto pausado não é contado como produtividade.',
    ],
    sources: [{
      id: 'focus-pause',
      file: 'src/pages/Focus.jsx',
      section: 'pauseFocusTimer e resetFocusTimer',
      excerpt: 'A página controla pausa, retomada, reinício e finalização do timer persistido.',
      url: '',
    }],
  }),
  doc({
    id: 'foco-atividades-modos',
    title: 'Escolher atividades e modos',
    category: 'focos',
    prompts: [
      'como escolher uma atividade',
      'como criar uma atividade',
      'quero adicionar um modo de foco',
      'como ajustar meus focos',
      'onde edito minhas atividades',
    ],
    keywords: ['atividade', 'objetivo', 'modo', 'foco', 'criar', 'editar', 'ajustar', 'personalizar', 'duracao', 'duração'],
    answer: [
      'A seleção de atividades organiza o foco por assunto. Você pode criar novas atividades e escolher uma cor para cada uma.',
      'Em ajustar focos, edite os modos personalizados, suas durações, cores e ícones. A preferência de exibição pode ser caixa central ou drawer.',
    ],
    sources: [
      {
        id: 'focus-goals',
        file: 'src/pages/Focus.jsx',
        section: 'createGoal e GoalSettingsDialog',
        excerpt: 'A página cria, seleciona, edita e mantém as atividades personalizadas no armazenamento local.',
        url: '',
      },
      {
        id: 'focus-modes',
        file: 'src/components/FocusSettingsDialog.jsx',
        section: 'focus-presentation-settings',
        excerpt: 'O diálogo permite ajustar focos e escolher entre caixa central e drawer para a criação.',
        url: '',
      },
    ],
  }),
  doc({
    id: 'ciclos-configurar',
    title: 'Configurar ciclos de foco',
    category: 'ciclos',
    prompts: [
      'como configurar um ciclo',
      'quero usar pomodoro',
      'como criar uma rotina de foco',
      'onde ajusto as pausas',
      'como escolher uma rotina',
    ],
    keywords: ['ciclo', 'rotina', 'pomodoro', 'pausa', 'foco', 'descanso', 'configurar', 'duracao', 'duração', 'repeticao', 'repetição'],
    answer: [
      'Na área de ciclos da tab Foco, escolha uma rotina pronta ou configure uma rotina personalizada.',
      'As rotinas definem minutos de foco, pausa curta, pausa longa e quantos focos acontecem antes da pausa longa. As pausas são iniciadas manualmente.',
    ],
    sources: [
      {
        id: 'cycle-controls',
        file: 'src/pages/Focus.jsx',
        section: 'Ciclos, Biblioteca de rotinas e Controles do descanso',
        excerpt: 'A tela reúne seleção de rotina, progresso do ciclo e controles para iniciar ou encerrar descansos.',
        url: '',
      },
      {
        id: 'cycle-rules',
        file: 'src/lib/focusCycle.js',
        section: 'normalizeNamedRoutine e nextCycleAfterFocus',
        excerpt: 'As funções puras validam durações de pausa e calculam a próxima fase do ciclo.',
        url: '',
      },
    ],
    featured: true,
  }),
  doc({
    id: 'regras-criar',
    title: 'Criar e editar regras',
    category: 'regras',
    prompts: [
      'como criar uma regra',
      'quero adicionar um hábito',
      'como configurar uma regra',
      'onde edito minhas regras',
      'como excluir uma regra',
    ],
    keywords: ['regra', 'regras', 'habito', 'hábito', 'gatilho', 'acao', 'ação', 'criar', 'editar', 'excluir', 'ativar', 'desativar'],
    answer: [
      'Na tab Regras, use a ação de nova regra para escolher um gatilho, definir a ação e salvar o comportamento local.',
      'Regras podem ser editadas, ativadas ou desativadas sem perder o registro. A exclusão remove a regra e suas referências na interface.',
    ],
    sources: [{
      id: 'rules-management',
      file: 'src/pages/Habits.jsx',
      section: 'handleNewRule, handleEditRule e handleDeleteRule',
      excerpt: 'A página de Regras controla o formulário, a edição, a exclusão e o estado habilitado das regras.',
      url: '',
    }],
    featured: true,
  }),
  doc({
    id: 'regras-eventos-foco',
    title: 'Usar regras com eventos de foco',
    category: 'regras',
    prompts: [
      'como uma regra funciona no foco',
      'regra quando começar foco',
      'quero aviso depois de alguns minutos',
      'como acompanhar avisos de regras',
      'onde confirmo um aviso',
    ],
    keywords: ['regra', 'evento', 'foco', 'aviso', 'notificacao', 'notificação', 'tempo', 'minutos', 'confirmar', 'dispensar'],
    answer: [
      'As regras locais respondem a eventos simulados do fluxo de foco, como início, fim e tempo decorrido.',
      'Avisos pendentes aparecem em ordem de criação e podem ser confirmados ou dispensados. O histórico mantém até 300 eventos únicos.',
    ],
    sources: [
      {
        id: 'rule-events',
        file: 'src/models/habit.js',
        section: 'dispatchRuleEvent e pending events',
        excerpt: 'O modelo valida eventos, evita duplicações por sessão e limita o histórico persistido.',
        url: '',
      },
      {
        id: 'rule-prompt',
        file: 'src/pages/Focus.jsx',
        section: 'PendingRulePrompt',
        excerpt: 'A tela de Foco mostra o aviso pendente e oferece confirmação ou dispensa.',
        url: '',
      },
    ],
  }),
  doc({
    id: 'notas-historico-sessoes',
    title: 'Consultar o histórico de sessões',
    category: 'notas',
    prompts: [
      'onde vejo meus focos antigos',
      'como consultar o diario',
      'quero ver o historico',
      'onde encontro minhas sessões',
      'como acompanhar meu progresso',
    ],
    keywords: ['notas', 'diario', 'diário', 'historico', 'histórico', 'sessoes', 'sessões', 'focos', 'progresso', 'calendario', 'calendário'],
    answer: [
      'A tab Notas reúne o diário, o calendário e o histórico das sessões registradas pelo foco.',
      'As estatísticas são calculadas a partir das sessões persistidas, permitindo consultar duração, atividade e evolução por período.',
    ],
    sources: [
      {
        id: 'diary-page',
        file: 'src/pages/Diary.jsx',
        section: 'registros e diary-workspace-tabs',
        excerpt: 'A página organiza registros de sessões, calendário, estatísticas e as áreas de trabalho do diário.',
        url: '',
      },
      {
        id: 'diary-analytics',
        file: 'src/lib/analytics.js',
        section: 'derivação de estatísticas',
        excerpt: 'Os dados do diário são derivados das sessões locais para formar os resumos exibidos.',
        url: '',
      },
    ],
    featured: true,
  }),
  doc({
    id: 'notas-editar-sessao',
    title: 'Editar ou apagar uma sessão',
    category: 'notas',
    prompts: [
      'como editar uma sessão',
      'quero corrigir um registro',
      'como apagar um foco do diario',
      'posso alterar a duração',
      'onde excluo uma sessão',
    ],
    keywords: ['sessao', 'sessão', 'editar', 'apagar', 'excluir', 'diario', 'diário', 'registro', 'duracao', 'duração', 'nota'],
    answer: [
      'Abra um registro na tab Notas para editar seus dados pelo diálogo de edição.',
      'A sessão pode ser alterada ou excluída do histórico. O timer de pausa não cria registros no diário.',
    ],
    sources: [
      {
        id: 'edit-session',
        file: 'src/pages/Diary.jsx',
        section: 'openEdit',
        excerpt: 'A página abre o diálogo de edição e atualiza ou remove a sessão selecionada.',
        url: '',
      },
      {
        id: 'edit-session-dialog',
        file: 'src/components/EditSessionDialog.jsx',
        section: 'formulário de edição',
        excerpt: 'O componente apresenta os campos editáveis de uma sessão e confirma a alteração.',
        url: '',
      },
    ],
  }),
  doc({
    id: 'notas-anotacoes',
    title: 'Organizar anotações do diário',
    category: 'notas',
    prompts: [
      'como criar uma anotação',
      'onde escrevo uma nota',
      'quero organizar meu diario',
      'como salvar uma referencia',
      'posso guardar um link nas notas',
    ],
    keywords: ['nota', 'anotacao', 'anotação', 'diario', 'diário', 'link', 'referencia', 'referência', 'texto', 'organizar'],
    answer: [
      'Use as áreas de notas do diário para registrar informações relacionadas ao seu dia e às sessões.',
      'Links e referências podem ser salvos na área correspondente do diário para consulta posterior, sempre dentro do armazenamento local da aplicação.',
    ],
    sources: [{
      id: 'diary-notes',
      file: 'src/components/DiaryNotes.jsx',
      section: 'diary-notes-links-card e saveDiaryLink',
      excerpt: 'O componente apresenta as notas do diário e permite salvar links associados ao espaço de anotações.',
      url: '',
    }],
  }),
  doc({
    id: 'vagas-buscar',
    title: 'Buscar vagas',
    category: 'vagas',
    prompts: [
      'como procurar vagas',
      'onde vejo oportunidades',
      'quero buscar um emprego',
      'como filtrar vagas',
      'tem busca por cargo e local',
    ],
    keywords: ['vagas', 'emprego', 'trabalho', 'buscar', 'pesquisar', 'filtro', 'cargo', 'local', 'oportunidade', 'empresa'],
    answer: [
      'Na tab Vagas, use a busca e os filtros para explorar oportunidades disponíveis no portal de empregos.',
      'Os resultados podem ser analisados e filtrados conforme os critérios exibidos pela página, sem impedir o restante do app de funcionar localmente.',
    ],
    sources: [
      {
        id: 'jobs-page',
        file: 'src/pages/Jobs.jsx',
        section: 'nexo-job-space',
        excerpt: 'A página de Vagas combina o acompanhamento local com os fluxos opcionais de oportunidades públicas.',
        url: '',
      },
      {
        id: 'job-search',
        file: 'src/components/JobSearch.jsx',
        section: 'componente de busca',
        excerpt: 'O componente reúne os campos e controles para pesquisar oportunidades.',
        url: '',
      },
    ],
    featured: true,
  }),
  doc({
    id: 'vagas-salvar-candidatura',
    title: 'Salvar e acompanhar uma vaga',
    category: 'vagas',
    prompts: [
      'como salvar uma vaga',
      'quero acompanhar uma candidatura',
      'onde vejo minhas vagas salvas',
      'como marcar uma vaga de interesse',
      'posso organizar minhas candidaturas',
    ],
    keywords: ['vaga', 'salvar', 'candidatura', 'candidaturas', 'interesse', 'pipeline', 'etapa', 'acompanhar', 'processo', 'emprego'],
    answer: [
      'Use o fluxo de salvar interesse para manter uma cópia local da vaga e acompanhar seu processo.',
      'O pipeline organiza as etapas da candidatura. Registros públicos e cópias privadas mantêm seus campos de origem, publicação, moderação e acompanhamento.',
    ],
    sources: [
      {
        id: 'jobs-pipeline',
        file: 'src/pages/Jobs.jsx',
        section: 'nexo-job-pipeline e Interesses salvos',
        excerpt: 'A página oferece o acompanhamento local de vagas salvas e suas etapas de candidatura.',
        url: '',
      },
      {
        id: 'job-records',
        file: 'src/models/job.js',
        section: 'normalização de registros',
        excerpt: 'O modelo preserva a origem e os campos de publicação, moderação, propriedade e acompanhamento.',
        url: '',
      },
    ],
  }),
  doc({
    id: 'vagas-perfil',
    title: 'Configurar perfil profissional',
    category: 'vagas',
    prompts: [
      'como criar meu perfil profissional',
      'onde edito meu perfil de carreira',
      'quero configurar minhas habilidades',
      'como melhorar as vagas recomendadas',
      'onde coloco minha experiencia',
    ],
    keywords: ['perfil', 'profissional', 'carreira', 'habilidades', 'experiencia', 'experiência', 'curriculo', 'currículo', 'preferencias', 'vagas'],
    answer: [
      'Na área de carreira da tab Vagas, preencha o perfil profissional com as informações disponíveis no assistente.',
      'As preferências e interesses ajudam a organizar a experiência local de vagas e o acompanhamento das oportunidades.',
    ],
    sources: [{
      id: 'career-profile',
      file: 'src/components/CareerProfileWizard.jsx',
      section: 'CareerProfileWizard',
      excerpt: 'O assistente conduz o preenchimento e a atualização do perfil profissional.',
      url: '',
    }],
  }),
  doc({
    id: 'links-salvar',
    title: 'Salvar um link',
    category: 'links',
    prompts: [
      'como salvar um link',
      'quero guardar uma pagina',
      'como adicionar um site',
      'posso colar um link rapidamente',
      'onde salvo uma referencia',
    ],
    keywords: ['link', 'salvar', 'site', 'pagina', 'página', 'url', 'referencia', 'referência', 'colar', 'capturar'],
    answer: [
      'Na tab Links, abra o formulário de captura e cole ou digite a URL. O Nexo normaliza o endereço e permite adicionar nome, tags, nota e coleção.',
      'O fluxo também aceita conteúdo compartilhado para abrir a tela de salvamento com o link preenchido.',
    ],
    sources: [
      {
        id: 'links-save',
        file: 'src/pages/Links.jsx',
        section: 'openSheet, quickSave e shareDraft',
        excerpt: 'A página abre o formulário de salvamento, processa a captura rápida e recebe links compartilhados.',
        url: '',
      },
      {
        id: 'link-model',
        file: 'src/models/link.js',
        section: 'addLink e normalizeUrl',
        excerpt: 'O modelo valida e normaliza links antes de adicioná-los ao armazenamento local.',
        url: '',
      },
    ],
    featured: true,
  }),
  doc({
    id: 'links-buscar-filtrar',
    title: 'Buscar e filtrar links',
    category: 'links',
    prompts: [
      'como buscar um link salvo',
      'quero pesquisar nos meus links',
      'como ver só favoritos',
      'onde ficam os links nao lidos',
      'como filtrar minha biblioteca',
    ],
    keywords: ['links', 'buscar', 'pesquisar', 'filtro', 'favoritos', 'nao lidos', 'não lidos', 'titulo', 'título', 'site', 'etiqueta', 'tag'],
    answer: [
      'Use o botão de busca da tab Links para pesquisar por título, site, etiqueta ou nota.',
      'Os filtros permitem alternar entre todos, não lidos e favoritos. A pesquisa é aplicada à coleção atual ou à biblioteca geral.',
    ],
    sources: [
      {
        id: 'links-search',
        file: 'src/pages/Links.jsx',
        section: 'searching, query e FILTERS',
        excerpt: 'A página controla a busca, os filtros e a exibição dos resultados da coleção atual.',
        url: '',
      },
      {
        id: 'links-filter-model',
        file: 'src/models/link.js',
        section: 'searchLinks e filterLinks',
        excerpt: 'As funções do modelo procuram texto nos links e aplicam os filtros de leitura e favorito.',
        url: '',
      },
    ],
  }),
  doc({
    id: 'links-colecoes',
    title: 'Organizar links em coleções',
    category: 'links',
    prompts: [
      'como criar uma pasta de links',
      'quero organizar minhas paginas',
      'como mover um link para uma coleção',
      'posso criar subpastas',
      'como renomear uma coleção',
    ],
    keywords: ['links', 'colecao', 'coleção', 'pasta', 'subpasta', 'organizar', 'mover', 'renomear', 'excluir', 'sistema'],
    answer: [
      'Crie coleções para separar seus links por assunto e mova cada item para a pasta desejada.',
      'A aplicação permite uma camada de subpastas. Coleções podem ser renomeadas, arquivadas ou removidas; ao remover uma coleção, os links voltam para a caixa.',
    ],
    sources: [
      {
        id: 'links-collections',
        file: 'src/pages/Links.jsx',
        section: 'coleções, subpastas e menu da coleção',
        excerpt: 'A página cria coleções, abre subpastas, move links e oferece ações de renomear, arquivar e excluir.',
        url: '',
      },
      {
        id: 'collection-model',
        file: 'src/models/link.js',
        section: 'addCollection, renameCollection e removeCollection',
        excerpt: 'O modelo valida nomes, limita a hierarquia a um nível e devolve links órfãos para a caixa.',
        url: '',
      },
    ],
  }),
  doc({
    id: 'links-favoritos-lixeira',
    title: 'Favoritar, excluir e restaurar links',
    category: 'links',
    prompts: [
      'como favoritar um link',
      'onde vejo meus favoritos',
      'como excluir um link',
      'quero recuperar um link apagado',
      'como esvaziar a lixeira',
    ],
    keywords: ['link', 'favorito', 'excluir', 'apagar', 'lixeira', 'restaurar', 'recuperar', 'remover', 'marcar', 'backup'],
    answer: [
      'Marque links como favoritos para encontrá-los pelo filtro correspondente. A ação pode ser feita sem sair da biblioteca.',
      'Links excluídos ficam na lixeira por um período e podem ser restaurados. A limpeza definitiva remove os itens expirados ou descartados.',
    ],
    sources: [
      {
        id: 'links-actions',
        file: 'src/pages/Links.jsx',
        section: 'toggleFavorite, trashLinks e restoreLinks',
        excerpt: 'A página apresenta as ações de favorito, exclusão, restauração e limpeza da lixeira.',
        url: '',
      },
      {
        id: 'link-trash',
        file: 'src/models/link.js',
        section: 'purgeTrash',
        excerpt: 'O modelo remove automaticamente itens de lixeira que ultrapassaram o prazo definido.',
        url: '',
      },
    ],
  }),
  doc({
    id: 'config-backup',
    title: 'Exportar e importar dados',
    category: 'config',
    prompts: [
      'como fazer backup',
      'quero exportar meus dados',
      'como importar um backup',
      'posso levar meus dados para outro aparelho',
      'como restaurar o app',
    ],
    keywords: ['backup', 'dados', 'exportar', 'importar', 'restaurar', 'migrar', 'json', 'seguranca', 'segurança', 'armazenamento'],
    answer: [
      'A área de gerenciamento de dados exporta os valores permitidos do armazenamento local em um arquivo JSON.',
      'Na importação, o Nexo valida a estrutura e os formatos antes de restaurar os dados. O recurso inclui as chaves persistidas previstas pela lista de backup.',
    ],
    sources: [
      {
        id: 'data-management',
        file: 'src/components/DataManagement.jsx',
        section: 'exportação, importação e limpeza',
        excerpt: 'O componente oferece exportar, importar e limpar os dados persistidos da aplicação.',
        url: '',
      },
      {
        id: 'backup-schema',
        file: 'src/lib/backup.js',
        section: 'BACKUP_KEYS e validateBackup',
        excerpt: 'O serviço define a lista permitida e valida o formato dos dados antes da restauração.',
        url: '',
      },
    ],
    featured: true,
  }),
  doc({
    id: 'config-conta-offline',
    title: 'Usar o Nexo offline e com conta',
    category: 'config',
    prompts: [
      'o app funciona sem internet',
      'como usar o modo offline',
      'preciso de uma conta',
      'como separar meus dados por conta',
      'o que acontece sem supabase',
    ],
    keywords: ['offline', 'local', 'conta', 'login', 'supabase', 'sincronizar', 'armazenamento', 'privacidade', 'guest', 'conexao', 'conexão'],
    answer: [
      'Foco, diário, regras, links e fluxos locais continuam disponíveis sem Supabase ou sem o serviço de push.',
      'Quando uma conta é verificada, os dados passam para o escopo da conta. O armazenamento local é separado por escopo, mas não é criptografia.',
    ],
    sources: [
      {
        id: 'account-workspace',
        file: 'src/components/AccountWorkspace32_3_3.jsx',
        section: 'verificação de sessão e montagem do workspace',
        excerpt: 'O componente verifica a identidade opcional antes de montar o estado privado da conta.',
        url: '',
      },
      {
        id: 'scoped-storage',
        file: 'src/lib/accountStorage32_3_3.js',
        section: 'scopedStorage',
        excerpt: 'O helper cria namespaces separados para o espaço convidado e para cada conta verificada.',
        url: '',
      },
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
      ...item.sources.map((source) => `${source.section} ${source.excerpt}`),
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
  return HELP_DOCS.filter((item) => item.sources.length > 0);
}

export function getTips() {
  return HELP_DOCS.filter((item) => Boolean(item.tip));
}
