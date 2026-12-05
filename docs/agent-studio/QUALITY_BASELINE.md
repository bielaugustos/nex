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

[PR #4](https://github.com/bielaugustos/nex/pull/4) permanece em rascunho; [execução 47476997659](https://github.com/bielaugustos/nex/actions/runs/47476997659) falhou ao resolver candidato de dependências (erro interno npm edgesOut). A auditoria anterior registrou 13 pacotes sinalizados na raiz e zero alertas nas auditorias de produção e servidor; não significa ausência de vulnerabilidades. Esta consolidação não atualiza dependências nem resolve o PR #4.

## Política de gates e revisão

Após npm ci bem-sucedido, checagem estática, testes e build são etapas independentes. Todas precisam passar para CI verde; o resumo informa falhas e etapas puladas. A infraestrutura não deve ocultar falhas do baseline. Não marcar NX-01 verified até resolver ou classificar as falhas com evidência e executar gates completos. Validação manual Safari/iOS e dados sintéticos ainda necessária. Nunca fazer merge/deploy automático.
