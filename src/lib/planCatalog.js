// Catálogo informativo da etapa 31.6. NÃO constitui autorização ou cobrança.
export const PLAN_CATALOG = Object.freeze({
  free: Object.freeze({
    id: 'free',
    name: 'Gratuito',
    benefits: Object.freeze([
      'Sessões de foco e registro no diário',
      'Planejamento e regras essenciais',
      'Consulta às vagas públicas',
      'Exportação dos próprios dados',
    ]),
  }),
  plus: Object.freeze({
    id: 'plus',
    name: 'Nexo+',
    benefits: Object.freeze([
      'Relatórios aprofundados de evolução',
      'Mais opções de organização de regras e atividades',
      'Filtros e visão histórica avançada',
      'Recursos futuros identificados no lançamento',
    ]),
  }),
});

// A infraestrutura de autenticação/cobrança ainda não existe nesta etapa.
export const BILLING_AVAILABLE = false;
export const ENTITLEMENTS_ENFORCED = false;
