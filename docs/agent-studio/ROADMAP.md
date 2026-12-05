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
- NX-01: baseline registrado em [QUALITY_BASELINE.md](QUALITY_BASELINE.md); 13 falhas funcionais ainda requerem diagnóstico e correção. A CI proposta registra build mesmo quando Vitest falha.
- Security Sprint 01: [PR #4](https://github.com/bielaugustos/nex/pull/4) incorporado pelo proprietário sem patches. [PR #6](https://github.com/bielaugustos/nex/pull/6) resolve a árvore npm 11 e incorpora lockfile verificado; candidato reduziu alertas de 13 para 4 moderados, build passou, 13 falhas Vitest preexistentes permanecem. Aguardar checks do commit final e revisão; preservar PWA até resolver cadeia Workbox. NX-03 completo continua dependente de NX-01.
- Os itens posteriores conservam os pré-requisitos e não estão liberados por esta atualização.

Fora do escopo inicial: expansão de funcionalidades antes da estabilidade, troca de stack, publicação App Store, pagamentos, migrações destrutivas, acesso a dados de produção. O proprietário decide mudanças de escopo.
