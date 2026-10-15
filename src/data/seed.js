export const initialRules = [
  { id: 1, name: 'Modo Não Perturbe', description: 'Se a "Sessão de Foco" começar, ativar Não Perturbe em todos os dispositivos.', category: 'Programação', enabled: true, icon: 'bell' },
  { id: 2, name: 'Rádio Lofi', description: 'Se o objetivo for "Programação", tocar playlist Lofi Hip Hop no Spotify.', category: 'Escrita', enabled: false, icon: 'music' },
];

export const templates = [
  { name: 'Modo Zen', description: 'Desativar Wi-Fi e bloquear redes sociais.' },
  { name: 'Pausa para Café', description: 'Timer de 5min após 50min de foco.' },
];

const now = Date.now();
export const initialSessions = [
  {
    id: 3,
    timestamp: now - 24 * 60 * 60 * 1000,
    title: 'Estudar JavaScript',
    category: 'Estudo',
    note: 'Consegui compreender o exercício, mas me distraí no início. Amanhã quero revisar os conceitos antes de começar.',
    minutes: 25,
    rating: 4,
  },
  {
    id: 1,
    timestamp: now - 2 * 60 * 60 * 1000,
    title: 'Refatoração do Módulo de Auth',
    category: 'Programação',
    note: 'Senti um foco profundo após 15min. A playlist de Lofi ajudou a bloquear o ruído do escritório.',
    minutes: 40,
    rating: 4,
  },
  {
    id: 2,
    timestamp: now - 14 * 60 * 60 * 1000,
    title: 'Specs do Produto v2',
    category: 'Escrita',
    note: 'Um pouco de fricção ao começar. Fiz 2 pausas curtas, mas finalizei a lógica principal.',
    minutes: 25,
    rating: 4,
  },
];

export const initialJobs = [
  { id: 1, title: 'Coordenador de Logística', company: 'Swift Delivery Co.', salary: 'R$ 24/h', type: 'Tempo Integral', location: 'Remoto', category: 'Logística', verified: false },
  { id: 2, title: 'Gerente de Armazém', company: 'Global Hubs Inc.', salary: 'R$ 65k - 80k', type: 'Contrato', location: 'Presencial', category: 'Operações', verified: false },
];
