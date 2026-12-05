# Roadmap — preparação de MVP

Fila inicial proposta, ordenada por risco. Status: todo / in-progress / blocked / verified. Apenas um item ativo por agente; não iniciar item dependente antes de resolver bloqueios. Não há datas de release prometidas.

| ID | Prioridade | Entrega | Aceite / evidência | Dependência | Status |
|---|---|---|---|---|---|
| NX-00 | P0 | Infra de agentes + CI | PR com memória, CI e verificação de infraestrutura; revisão humana | — | verified |
| NX-01 | P0 | Baseline de qualidade | npm ci, verify:beta -- --full e teste de infraestrutura com resultados registrados; classificar falhas | NX-00 | in-progress |
| NX-02 | P0 | Integridade offline e backups | Dados sintéticos sobrevivem recarga, export/import; inválidos rejeitados; sem perda/duplicação | NX-01 | todo |
| NX-03 | P0 | Segurança e privacidade | Revisão de auth, armazenamento, push e RLS quando aplicável; riscos e correções testadas | NX-01 | todo |
| NX-04 | P1 | PWA e timer | Instalação, offline, retomada de timer e atualização de SW verificados em browser e iOS quando disponível | NX-02 | todo |
| NX-05 | P1 | Experiência mobile | Navegação, foco, regras, notas, vagas, tarefas e acessibilidade validados; regressões documentadas | NX-01 | todo |
| NX-06 | P1 | Importação de planejamento | Inspecionar contrato real de tasks e backup; proposta de import não destrutivo, IDs estáveis, preview e testes; aprovação antes de alterar formato | NX-02 | todo |
| NX-07 | P1 | Documentação e operação | README e mapa de recursos locais/remotos atualizados com evidências; manual de suporte | NX-01 | todo |
| NX-08 | P1 | Candidato a MVP | Gates verdes, validação de usuário e riscos remanescentes aceitos; release proposta em PR | NX-02 a NX-07 | todo |

## Evidência e bloqueios (2026-12-05)
- NX-00: [PR #3](https://github.com/bielaugustos/nex/pull/3) incorporado; teste de integridade passou. Isto não significa que a aplicação esteja aprovada.
- NX-01: [PR #7](https://github.com/bielaugustos/nex/pull/7) corrigiu as 13 falhas históricas de teste por alinhamento à interface/contratos vigentes; [CI de qualidade](https://github.com/bielaugustos/nex/actions/runs/47479956990) aprovou 632/632 testes, estática e build. Aguardar revisão humana e checks do head final; teste manual Safari/iOS/offline pendente. Ver [QUALITY_BASELINE.md](QUALITY_BASELINE.md).
- Security Sprint 01: PR #4 e [PR #6](https://github.com/bielaugustos/nex/pull/6) mesclados pelo proprietário; patches no lockfile atual. PR #7 confirma 4 alertas moderados remanescentes na cadeia Workbox/PWA (zero altos/críticos). Não aplicar downgrade automático. NX-03 completo continua dependente de NX-01.
- Os itens posteriores conservam os pré-requisitos e não estão liberados por esta atualização.

Fora do escopo inicial: expansão de funcionalidades antes da estabilidade, troca de stack, publicação App Store, pagamentos, migrações destrutivas, acesso a dados de produção. O proprietário decide mudanças de escopo.
