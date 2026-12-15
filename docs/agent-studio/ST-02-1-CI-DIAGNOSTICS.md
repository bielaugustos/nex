# ST-02.1 — Diagnóstico de CI (2026-12-14)

Status: bloqueado; diagnóstico documental, não correção comprovada.
Base: 994bbc8c45fde22a19d72d4b878209c78227effa. PR #25 integrado; nenhum PR aberto na consulta anterior à criação da branch.

## Evidências
- [PR #25](https://github.com/bielaugustos/nex/pull/25): corrige resolução de imports ?raw em scripts/checks/verify-27-7.mjs e seletor de backup em src/lib/__tests__/offlineIntegrityNX02.test.js. Revisão automatizada sem apontamentos não substitui testes.
- Head 0fc04a9da3a665c14d8fef615e66c5ad9f28a44f: [Quality #39](https://github.com/bielaugustos/nex/actions/runs/49428632132) e [Security #37](https://github.com/bielaugustos/nex/actions/runs/49428631940), ambos completed/failure; consultas de jobs retornaram listas vazias. Não há logs individuais disponíveis por esta consulta.
- Capturas fornecidas pelo proprietário mostram duração igual de 6min43s, sem artefatos ou tempo faturável informado. Isso não identifica a causa.
- Consulta de runs push do SHA de integração retornou lista vazia. Não comprova ausência de outros eventos.
- Comentário Vercel no PR #25 informa preview Ready; não comprova gates verdes nem estado de produção.
- Baseline anterior documentado em QUALITY_BASELINE.md: PR #22, 676/677, estática falhou, build e segurança aprovados. Não atribuir esse resultado ao #25.

## Árvore de diagnóstico
1. Se não há jobs, obter anotações da execução e verificar disponibilidade de runner, fila, restrições de Actions e faturamento com o proprietário. Não alterar permissões, gastos ou runners.
2. Se jobs aparecem, registrar primeiro passo falho, mensagem e SHA; distinguir setup/npm ci, estática, Vitest, build, infraestrutura e npm audit. Redigir segredos e dados pessoais.
3. Se falha de código comprovada, corrigir apenas a causa em PR separado com regressão sintética. Não reduzir asserções, cobertura ou severidade de auditoria.
4. Se falha externa confirmada, solicitar autorização antes de reexecutar workflows. Não repetir execuções indefinidamente.

## Aceite
Node 22.12+ da série 22; npm ci; npm run verify:beta -- --full; node scripts/checks/verify-agent-infra.mjs; auditorias existentes geral, produção e Web Push. Registrar SHA, resultados e logs reais. Validar cancelamento de restore e importação de planejamento em Safari/iOS com dados sintéticos. Manter ST-03 e KI bloqueados até os pré-requisitos do roadmap. Nenhum teste local ou manual executado nesta sessão; nenhuma vulnerabilidade nova confirmada. Não alterar aplicação, workflows, dependências, backup ou produção neste PR.

Rollback antes de merge: fechar PR. Após merge, reverter apenas documentação mediante autorização.
