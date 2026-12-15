# Baseline de qualidade — 2026-12-05

Fonte oficial: bielaugustos/nex. Versão 0.2.0-beta.1. Dados históricos verificados em logs de CI; não são resultados do PR atual.

| Gate | PR #3 / run 47472926591 | PR #4 / run 47476997680 |
|---|---|---|
| Integridade da infraestrutura | Aprovado | Aprovado |
| npm ci | Aprovado | Aprovado |
| Pré-auditoria beta e checagem estática | Aprovado | Aprovado |
| Vitest | 616/629; 13 falhas | 616/629; 13 falhas |
| Build no gate principal | Não executado | Não executado |

Evidências: [PR #3](https://github.com/bielaugustos/nex/pull/3), [CI original](https://github.com/bielaugustos/nex/actions/runs/47472926591), [CI da branch de segurança](https://github.com/bielaugustos/nex/actions/runs/47476997680). 102 arquivos de testes (99 aprovados, 3 com falhas); 322 módulos examinados pela verificação estática.

## Fila de regressões NX-01

| Grupo | Falhas | Critério de aceite |
|---|---:|---|
| MarkdownEditor | 11 | Conferir seleção, formatação, foco de teclado/toque, fallback semântico e ordem de blocos; preservar UX desejada e dados |
| Modal | 1 | Confirmar contrato visual pretendido e testar apresentação padrão e variantes |
| RadialFocusTimer | 1 | Confirmar contrato de progresso dos anéis e limites de segmentos |
| Build/PWA | Não avaliado no gate principal | Build independente, dist/index.html e teste manual de instalação, recarga e atualização offline |

Não presumir que falha significa bug no produto nem que teste está desatualizado; analisar contrato e evidência. Não remover, pular ou relaxar testes para obter aprovação.

## Segurança (trilha separada)

[PR #4](https://github.com/bielaugustos/nex/pull/4) foi mesclado pelo proprietário sem patches; [PR #6](https://github.com/bielaugustos/nex/pull/6) incorporou patches resolvidos com npm 11. A [auditoria final do PR #6](https://github.com/bielaugustos/nex/actions/runs/47479540811) registrou 4 alertas moderados na cadeia PWA, 0 críticos/altos/baixos e 0 em produção/servidor. O PR #7 preserva o lockfile e esses resultados foram novamente confirmados. Não significa ausência de vulnerabilidades.

## Política de gates e revisão

Após npm ci bem-sucedido, checagem estática, testes e build são etapas independentes. Todas precisam passar para CI verde; o resumo informa falhas e etapas puladas. A infraestrutura não deve ocultar falhas do baseline. Não marcar NX-01 verified até resolver ou classificar as falhas com evidência e executar gates completos. Validação manual Safari/iOS e dados sintéticos ainda necessária. Nunca fazer merge/deploy automático.

## NX-01 — Resultado do PR #7 (05/12/2026)

| Gate | Commit 0582212e7496e5c5df3a150569af23fd4d372b9c |
|---|---|
| Infraestrutura e npm ci | Aprovados |
| Estática | Aprovada; 322 módulos |
| Vitest | 632/632, 102/102 arquivos, 0 falhas |
| Build | Aprovado; precache 92 entradas |
| Auditoria de segurança | 4 moderados preexistentes; check vermelho |
| Safari/iOS e offline manual | Não executados |

Evidências: [qualidade 47479956990](https://github.com/bielaugustos/nex/actions/runs/47479956990) e [segurança 47479957066](https://github.com/bielaugustos/nex/actions/runs/47479957066). Três arquivos de testes alterados; três casos adicionais; comportamento atual da aplicação preservado. Os 13 testes antigos foram alinhados aos contratos atuais sem desativação. Resultado não substitui revisão do PR e validação manual. Gates de qualidade aprovados no commit de testes, confirmar execução final após atualização documental.

## 2026-12-14 — baseline observada no PR #22
Head b905a437d84d29e471b20821372bff31a82a689c. [CI qualidade](https://github.com/bielaugustos/nex/actions/runs/49416826711): infraestrutura e npm ci aprovados; estática falhou em verify-27-7.mjs; Vitest 676/677, 111/112 arquivos; build aprovado. Falha offlineIntegrityNX02.test.js: cancelamento de confirmação, mock esperado uma chamada recebeu zero. Causa ainda não classificada. [Segurança](https://github.com/bielaugustos/nex/actions/runs/49416826700) aprovada. ST-02 deve investigar sem relaxar contratos. Não representa execução nova na main.

## 2026-12-15 — PR #37
Quality #51 e Security #49 aprovados no head do PR. Infraestrutura, instalação, estática, Vitest e build aprovados no job 152214533488. Evidências e pendências em [ST-01/02](ST-01-02-ACCEPTANCE.md). Sem execução local ou manual.
