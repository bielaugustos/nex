# Roadmap — preparação de MVP

Fila inicial proposta, ordenada por risco. Status: todo / in-progress / blocked / verified. Apenas um item ativo por agente; não iniciar item dependente antes de resolver bloqueios. Não há datas de release prometidas.

| ID | Prioridade | Entrega | Aceite / evidência | Dependência | Status |
|---|---|---|---|---|---|
| NX-00 | P0 | Infra de agentes + CI | PR com memória, CI e verificação de infraestrutura; revisão humana | — | verified |
| NX-01 | P0 | Baseline de qualidade | npm ci, verify:beta -- --full e teste de infraestrutura com resultados registrados; classificar falhas | NX-00 | in-progress |
| NX-02 | P0 | Integridade offline e backups | Dados sintéticos sobrevivem recarga, export/import; inválidos rejeitados; sem perda/duplicação | NX-01 | in-progress |
| NX-03 | P0 | Segurança e privacidade | Revisão de auth, armazenamento, push e RLS quando aplicável; riscos e correções testadas | NX-01 | todo |
| NX-04 | P1 | PWA e timer | Instalação, offline, retomada de timer e atualização de SW verificados em browser e iOS quando disponível | NX-02 | todo |
| NX-05 | P1 | Experiência mobile | Navegação, foco, regras, notas, vagas, tarefas e acessibilidade validados; regressões documentadas | NX-01 | todo |
| NX-06 | P1 | Importação de planejamento | Inspecionar contrato real de tasks e backup; proposta de import não destrutivo, IDs estáveis, preview e testes; aprovação antes de alterar formato | NX-02 | todo |
| NX-07 | P1 | Documentação e operação | README e mapa de recursos locais/remotos atualizados com evidências; manual de suporte | NX-01 | todo |
| NX-08 | P1 | Candidato a MVP | Gates verdes, validação de usuário e riscos remanescentes aceitos; release proposta em PR | NX-02 a NX-07 | todo |

## Evidência e bloqueios (2026-12-05)
- NX-00: [PR #3](https://github.com/bielaugustos/nex/pull/3) incorporado; teste de integridade passou. Isto não significa que a aplicação esteja aprovada.
- NX-01: PR #7 mesclado pelo proprietário; [CI final](https://github.com/bielaugustos/nex/actions/runs/47480222629) aprovou 632/632 e build. Validação manual Safari/iOS/offline pendente; não liberar automaticamente etapas dependentes sem revisar seus critérios. Ver [QUALITY_BASELINE.md](QUALITY_BASELINE.md).
- Security Sprint 01: PR #8 mesclado pelo proprietário; [CI final de qualidade](https://github.com/bielaugustos/nex/actions/runs/47482372783) e [segurança](https://github.com/bielaugustos/nex/actions/runs/47482372779) aprovadas. Override Workbox temporário; 0 alertas npm não equivale a segurança absoluta. NX-03 ainda exige revisão de auth/storage/push/RLS.
- NX-02: [PR #9](https://github.com/bielaugustos/nex/pull/9) em rascunho; 19 testes sintéticos e proteções de backup v1. Primeira CI 648/651 (3 falhas no mock de confirm, corrigido); build e segurança passaram. Conferir checks finais, validação Safari/iOS/offline e riscos de reabertura autenticada. NX-06 conserva escopo incremental.
- Os itens posteriores conservam os pré-requisitos e não estão liberados por esta atualização.

Fora do escopo inicial: expansão de funcionalidades antes da estabilidade, troca de stack, publicação App Store, pagamentos, migrações destrutivas, acesso a dados de produção. O proprietário decide mudanças de escopo.


## Reconciliação — 2026-12-14 (ST-01)

Estado de integração confirmado via GitHub; merge não equivale a aceite técnico.
| Entrega | PR | Estado |
|---|---|---|
| NX-02 — backup | [#9](https://github.com/bielaugustos/nex/pull/9) | integrado; aceite técnico não inferido |
| DE-01 — importação incremental | [#10](https://github.com/bielaugustos/nex/pull/10) | integrado; aceite técnico não inferido |
| DE-02 — replanejamento | [#11](https://github.com/bielaugustos/nex/pull/11) | integrado; aceite técnico não inferido |
| FIX — leitura e interface | [#12](https://github.com/bielaugustos/nex/pull/12) | integrado; aceite técnico não inferido |
| DE-03 — qualidade | [#13](https://github.com/bielaugustos/nex/pull/13) | integrado; aceite técnico não inferido |
| DE-04 — leitura | [#14](https://github.com/bielaugustos/nex/pull/14) | integrado; aceite técnico não inferido |
| DE-05 — análise | [#15](https://github.com/bielaugustos/nex/pull/15) | integrado; aceite técnico não inferido |
| DE-06 — histórico | [#16](https://github.com/bielaugustos/nex/pull/16) | integrado; aceite técnico não inferido |
| DE-07 — pipeline | [#17](https://github.com/bielaugustos/nex/pull/17) | integrado; aceite técnico não inferido |
| UX — links | [#18](https://github.com/bielaugustos/nex/pull/18) | integrado; aceite técnico não inferido |
| UX — campos expansíveis | [#19](https://github.com/bielaugustos/nex/pull/19) | integrado; aceite técnico não inferido |
| UX — análise na ajuda | [#20](https://github.com/bielaugustos/nex/pull/20) | fechado sem merge; substituído pelo #22 |
| UX — revisão de campos e links | [#21](https://github.com/bielaugustos/nex/pull/21) | integrado; aceite técnico não inferido |
| UX — análise na ajuda (reaplicação) | [#22](https://github.com/bielaugustos/nex/pull/22) | integrado; aceite técnico não inferido |

PR #22: proprietário confirmou conclusão manual; painel presente na main. CI de qualidade do head falhou (676/677 testes, estática falhou, build aprovado); segurança aprovada. Ver [qualidade](https://github.com/bielaugustos/nex/actions/runs/49416826711) e [segurança](https://github.com/bielaugustos/nex/actions/runs/49416826700). Não liberar expansão antes de classificar e corrigir regressões.

| ID | Prioridade | Entrega | Dependência | Status |
|---|---|---|---|---|
| ST-01 | P0 | Reconciliar documentação e PRs | — | in-progress (revisão do PR) |
| ST-02 | P0 | Restabelecer baseline de qualidade e classificar falhas | ST-01 | todo |
| ST-03 | P1 | Inventário de duplicações e componentes | ST-02 | blocked |
| ST-04 | P1 | Padronização incremental de componentes | ST-03 | blocked |
| ST-05 | P1 | Critérios de regressão e aceite mobile | ST-04 | blocked |

Fases posteriores propostas: segurança/privacidade, design system mobile, DE-08 a DE-15, assistente local, integrações e distribuição. Escopo e dependências detalhados somente após baseline estável.
