export const initialRules = [
  { id: 1, name: 'Modo Não Perturbe', description: 'Se a "Sessão de Foco" começar, ativar Não Perturbe em todos os dispositivos.', category: 'Fundação', enabled: true, icon: 'bell' },
  { id: 2, name: 'Rádio Lofi', description: 'Se o objetivo for "Fundação", tocar playlist Lofi Hip Hop no Spotify.', category: 'Escrita', enabled: false, icon: 'music' },
];

export const templates = [
  { name: 'Modo Zen', description: 'Desativar Wi-Fi e bloquear redes sociais.' },
  { name: 'Pausa para Café', description: 'Timer de 5min após 50min de foco.' },
];

export const initialSessions = [
  {
    id: 'demo-session-1',
    timestamp: Date.now() - 6 * 24 * 60 * 60 * 1000,
    title: 'Planejar a semana',
    category: 'Fundação',
    note: 'Sessão de demonstração do relatório.',
    minutes: 25,
    rating: 4,
  },
  {
    id: 'demo-session-2',
    timestamp: Date.now() - 5 * 24 * 60 * 60 * 1000,
    title: 'Escrever proposta',
    category: 'Escrita',
    note: 'Sessão de demonstração do relatório.',
    minutes: 35,
    rating: 4,
  },
  {
    id: 'demo-session-3',
    timestamp: Date.now() - 4 * 24 * 60 * 60 * 1000,
    title: 'Estudar JavaScript',
    category: 'Estudo',
    note: 'Sessão de demonstração do relatório.',
    minutes: 25,
    rating: 4,
  },
  {
    id: 'demo-session-4',
    timestamp: Date.now() - 3 * 24 * 60 * 60 * 1000,
    title: 'Refatorar componente',
    category: 'Fundação',
    note: 'Sessão de demonstração do relatório.',
    minutes: 40,
    rating: 4,
  },
  {
    id: 'demo-session-5',
    timestamp: Date.now() - 2 * 24 * 60 * 60 * 1000,
    title: 'Praticar programação',
    category: 'Programação',
    note: 'Sessão de demonstração do relatório.',
    minutes: 50,
    rating: 5,
  },
  {
    id: 'demo-session-6',
    timestamp: Date.now() - 24 * 60 * 60 * 1000,
    title: 'Revisar anotações',
    category: 'Escrita',
    note: 'Sessão de demonstração do relatório.',
    minutes: 30,
    rating: 4,
  },
  {
    id: 'demo-session-7',
    timestamp: Date.now() - 2 * 60 * 60 * 1000,
    title: 'Estudar arquitetura',
    category: 'Estudo',
    note: 'Sessão de demonstração do relatório.',
    minutes: 45,
    rating: 4,
  },
];

export const initialCycleHistory = Array.from({ length: 7 }, (_, index) => {
  const day = Date.now() - index * 24 * 60 * 60 * 1000;
  return [
    {
      id: `demo-cycle-focus-${index}`,
      type: 'focus',
      status: 'completed',
      actualSeconds: 25 * 60,
      plannedSeconds: 25 * 60,
      routineName: 'Rotina clássica',
      routineId: 'classic',
      timestamp: day - 60 * 60 * 1000,
    },
    {
      id: `demo-cycle-break-${index}`,
      type: 'break',
      status: index % 3 === 0 ? 'interrupted' : 'completed',
      actualSeconds: index % 3 === 0 ? 2 * 60 : 5 * 60,
      plannedSeconds: 5 * 60,
      routineName: 'Rotina clássica',
      routineId: 'classic',
      timestamp: day - 30 * 60 * 1000,
    },
  ];
}).flat();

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
