export const initialRules = [
  { id: 1, name: 'Modo Não Perturbe', description: 'Se a "Sessão de Foco" começar, ativar Não Perturbe em todos os dispositivos.', category: 'Programação', enabled: true, icon: 'bell' },
  { id: 2, name: 'Rádio Lofi', description: 'Se o objetivo for "Programação", tocar playlist Lofi Hip Hop no Spotify.', category: 'Escrita', enabled: false, icon: 'music' },
];

export const templates = [
  { name: 'Modo Zen', description: 'Desativar Wi-Fi e bloquear redes sociais.' },
  { name: 'Pausa para Café', description: 'Timer de 5min após 50min de foco.' },
];

export const initialSessions = [
  {
    id: 3,
    timestamp: Date.now() - 24 * 60 * 60 * 1000,
    title: 'Estudar JavaScript',
    category: 'Estudo',
    note: 'Consegui compreender o exercício, mas me distraí no início.',
    minutes: 25,
    rating: 4,
  },
  {
    id: 1,
    timestamp: Date.now() - 2 * 60 * 60 * 1000,
    title: 'Refatoração do Módulo de Auth',
    category: 'Programação',
    note: 'Senti um foco profundo após 15min.',
    minutes: 40,
    rating: 4,
  },
  {
    id: 2,
    timestamp: Date.now() - 14 * 60 * 60 * 1000,
    title: 'Specs do Produto v2',
    category: 'Escrita',
    note: 'Finalize a lógica principal.',
    minutes: 25,
    rating: 4,
  },
];

export const initialJobs = [
  { id: 1, title: 'Coordenador de Logística', company: 'Swift Delivery Co.', salary: 'R$ 24/h', type: 'Tempo Integral', location: 'Remoto', category: 'Logística', source: 'manual', verified: false },
  { id: 2, title: 'Gerente de Armazém', company: 'Global Hubs Inc.', salary: 'R$ 65k - 80k', type: 'Contrato', location: 'Presencial', category: 'Operações', source: 'manual', verified: false },
  {
    id: 'community-example-1',
    title: 'Desenvolvedor Front-End Júnior',
    company: 'Estúdio Aurora',
    salary: 'A combinar',
    type: 'PJ',
    location: 'Remoto',
    category: 'Tecnologia',
    modality: 'Remoto',
    url: 'https://example.com/vagas/desenvolvedor-front-end-junior',
    description: 'Oportunidade compartilhada para atuação com interfaces web, colaboração em equipe e evolução gradual do produto.',
    notes: 'Exemplo local de oportunidade compartilhada pela comunidade.',
    status: 'Disponível',
    source: 'community',
    createdBy: { displayName: 'Comunidade Nexo' },
    verified: false,
  },
  {
    id: 'community-example-2',
    title: 'Analista de Conteúdo e Comunidade',
    company: 'Rede Horizonte',
    salary: 'R$ 4.500 - 6.000',
    type: 'Contrato',
    location: 'São Paulo, SP',
    category: 'Administração',
    modality: 'Híbrido',
    url: 'https://example.com/vagas/analista-conteudo-comunidade',
    description: 'Exemplo de vaga compartilhada para planejamento editorial, relacionamento com a comunidade e acompanhamento de indicadores.',
    notes: 'Registro de teste para futura integração com um banco de vagas compartilhado.',
    status: 'Disponível',
    source: 'community',
    createdBy: { displayName: 'Comunidade Nexo' },
    verified: false,
  },
];
