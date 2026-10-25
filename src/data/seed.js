export const initialRules = [
  { id: 1, name: 'Modo Não Perturbe', description: 'Se a "Sessão de Foco" começar, ativar Não Perturbe em todos os dispositivos.', category: 'Fundação', enabled: true, icon: 'bell' },
  { id: 2, name: 'Rádio Lofi', description: 'Se o objetivo for "Fundação", tocar playlist Lofi Hip Hop no Spotify.', category: 'Escrita', enabled: false, icon: 'music' },
];

export const templates = [
  { name: 'Modo Zen', description: 'Desativar Wi-Fi e bloquear redes sociais.' },
  { name: 'Pausa para Café', description: 'Timer de 5min após 50min de foco.' },
];

export const initialSessions = [];

export const initialCycleHistory = [];

export const initialJobs = [
  {
    id: 'community-example-3',
    title: 'Analista de Produto Júnior',
    company: 'Ateliê Horizonte',
    salary: 'R$ 4.500 - 6.000',
    type: 'Tempo Integral',
    location: 'Remoto',
    category: 'Produto',
    modality: 'Remoto',
    url: 'https://example.com/vagas/analista-produto-junior',
    description: 'Exemplo de vaga comunitária para apoiar pesquisas, organizar descobertas e acompanhar melhorias do produto.',
    notes: 'Vaga demonstrativa local da comunidade.',
    status: 'Disponível',
    source: 'community',
    communityVisible: true,
    createdBy: { displayName: 'Comunidade Nexo' },
    verified: false,
  },
];
