# NEXO Autonomous Studio

Memória técnica versionada para desenvolvimento assistido. Fonte oficial: bielaugustos/nex. Estado inicial: 2026-12-05; a infraestrutura deste PR não altera o aplicativo.

## Índice
- [QUALITY_BASELINE.md](QUALITY_BASELINE.md): evidências de CI, bloqueios e critérios para regressões.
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
A CI incorporada no PR #3 executa verificações em pull requests destinados à main. Não há agente recorrente provisionado, API key, merge automático, deploy ou alteração de proteção da main. O proprietário autoriza o ambiente Codex, inicia tarefas e aprova cada PR. Veja RUNBOOK.md.
