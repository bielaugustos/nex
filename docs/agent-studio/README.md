# NEXO Autonomous Studio

Memória técnica versionada para desenvolvimento assistido. Fonte oficial: bielaugustos/nex. Estado inicial: 2026-12-05; a infraestrutura deste PR não altera o aplicativo.

## Índice
- [AUDIT.md](AUDIT.md): fatos observados, riscos e lacunas.
- [ROADMAP.md](ROADMAP.md): fila de trabalho com critérios de aceite.
- [DECISIONS.md](DECISIONS.md): decisões e limites.
- [DEVELOPMENT_LOG.md](DEVELOPMENT_LOG.md): histórico verificável.
- [RUNBOOK.md](RUNBOOK.md): operação com Codex, CI e revisão.

## Papéis lógicos (não são seis serviços provisionados)
Produto: prioriza uma entrega pequena. Arquitetura: protege dados e offline. Engenharia: implementa. Design: valida UX e acessibilidade. QA/segurança: testa e identifica regressões. Release: consolida evidências e apresenta PR. O mesmo agente pode assumir esses papéis em sequência.

## Fonte de verdade
Código e testes atuais > decisões aceitas > roadmap > memória de conversas. README legado pode divergir da implementação. Separe fatos, hipóteses e solicitações. Não insira diários, backups pessoais ou segredos nesta memória.

## Estado da automação
CI executa verificações em pull requests destinados à main. Pushes na main também executam o build e o deploy de produção na Vercel pelo workflow `vercel-production.yml`. O deploy exige os secrets `VERCEL_TOKEN`, `VERCEL_ORG_ID` e `VERCEL_PROJECT_ID` configurados no ambiente `production`; não há merge automático nem alteração de proteção da main. Veja RUNBOOK.md.
