# Plano de implementação — estilização visual de blocos Markdown

## Objetivo

Permitir que cada bloco de uma nota de tarefa use cor de texto e cor de fundo próprias, preservando a compatibilidade das notas Markdown existentes, o autosave local-first e a apresentação responsiva do editor.

## UX

- O botão de seis pontos do bloco abre o menu contextual de tipo e estilo já existente; nele, grupos separados permitem escolher a cor do texto e do fundo.
- Cada grupo inclui opção padrão/reset, nome acessível, indicação visual e `aria-pressed` do valor ativo. A opção padrão restaura a aparência definida pelo tipo de bloco.
- Os tipos de bloco usam bordas arredondadas consistentes e handle alinhado à coluna de conteúdo, com alvo de toque de 44px.
- No mobile, as amostras rolam horizontalmente dentro do menu, sem ampliar a largura do editor; a barra mobile e desktop existentes permanecem distintas.

## Arquitetura e fluxo atual

`pages/NoteEditor.jsx` obtém a tarefa de `useStored('plan-items')`, inicializa `MarkdownEditor` e salva via `createPlanItem`, mantendo os dados locais. O editor converte `task.notes` em blocos com `markdownToBlocks`, mantém foco e estilos em cada objeto de bloco, executa autosave e o callback serializa o Markdown. `TaskDetailsDrawer` e `FocusPlanner` exibem o campo `notes` independentemente do editor. Não há um parser de bloco compartilhado baseado em IDs persistidos.

## Persistência e compatibilidade

O texto continua no campo `notes` como Markdown legado, inalterado pela estilização. A nova propriedade opcional `noteBlockStyles` é uma lista lateral ordenada, cada entrada com `type`, `content` e apenas as cores selecionadas. O sidecar é derivado do Markdown serializado/canônico: a normalização de bordas e a expansão de linhas de um bloco são refletidas antes de salvar. Na abertura, o editor associa a lista aos blocos por índice e valida tipo e conteúdo antes de aplicar estilos. Assim, IDs transitórios de parsing não participam da persistência; editar bloco no editor atualiza conteúdo e estilo juntos; notas antigas sem sidecar continuam com aparência padrão. `createPlanItem` sanitiza cores por allowlist, ignora payloads não array, limita o tamanho e omite o campo se não houver estilo customizado. Outros consumidores de `notes` não precisam interpretar metadados visuais.

Se conteúdo for reescrito externamente ou a estrutura da nota mudar sem atualizar o sidecar, os estilos não serão aplicados a blocos cujo tipo/conteúdo já não coincida; este fallback evita aplicar uma cor a um bloco incorreto. O teste em `src/lib/__tests__/backup.test.js` confirma que `buildBackup` e `restoreBackup` preservam `noteBlockStyles` dentro de `plan-items`. Esse roundtrip cobre a camada do backup, mas não substitui o ciclo real de exportar/importar pela UI.

## Etapas

1. Mapear ciclo de edição, `useStored`, `createPlanItem`, parser/serializador e leitores de `notes`; concluído.
2. Definir formato persistente independente do Markdown e dos IDs efêmeros, com validação defensiva e fallback para notas antigas; implementado.
3. Associar seletores de cor ao menu do handle e expor reset/seleção acessíveis; implementado.
4. Uniformizar radius e foco do bloco/handle, associar estado expandido do handle ao menu e conter overflow em telas estreitas; implementado em CSS/React, pendente validação em aparelhos.
5. Cobrir hidratação/salvamento, compatibilidade Markdown (incluindo trimming e linhas de um mesmo bloco) e dados inválidos; testes automatizados implementados, execução registrada ao final.
6. Adicionar testes automatizados para salvar/fechar/reabrir pela UI e para exportação/restore do campo lateral; concluído. Validar visualmente em dispositivos; pendente.

## Critérios de aceitação

- Cores de texto e de fundo podem ser ajustadas independentemente por bloco e resetadas separadamente.
- A cor escolhida fica perceptível no controle e é aplicada na edição e no modo de visualização formatado.
- Autosave e salvar/fechar/reabrir mantêm as cores sem inserir diretivas no Markdown e sem depender de IDs gerados no parsing.
- Notas Markdown antigas e consumidores que leem `notes` permanecem inalterados.
- Conteúdo divergente do sidecar não recebe estilo antigo por engano; valores de cor não permitidos são descartados.
- Handle, foco, border-radius e overflow são utilizáveis por teclado, toque e layouts estreitos; toolbar desktop/mobile não perde as ações existentes.
- Testes de contrato/editor e `git diff --check` passam.

## Acessibilidade

Os seletores são botões com rótulos nomeados e estado `aria-pressed`; os resets são explícitos e a escolha não depende apenas da cor, pois os nomes também identificam a amostra. Grupos recebem nomes acessíveis. Foco de teclado visível, alvos de toque ≥44px, ordem de tabulação natural e rolagem própria das amostras são necessários. Validar zoom, leitor de tela e `prefers-reduced-motion`; não adicionar animações que ignorem essa preferência.

## Responsividade e validação visual

CSS limita o editor ao viewport, mantém largura mínima flexível no campo, habilita rolagem horizontal contida de amostras e alvos maiores no mobile. A implementação não foi verificada por screenshot, servidor, build ou aparelho, conforme a preferência do projeto. Ainda requer validação manual em mobile estreito, tablets, orientação horizontal, teclado virtual/safe areas e desktop, inclusive linhas de título longas e tabelas.

## Riscos

- `noteBlockStyles` é campo adicional de item de plano. Backup/importação e captura local observados preservam o array integral; ainda falta teste automatizado de exportação/restore e validação de um ciclo real de replicação.
- A associação por índice mais tipo/conteúdo é independente de IDs, mas edição externa do Markdown invalida estilos daquele bloco, deliberadamente, em vez de arriscar associá-los incorretamente.
- Contraste de algumas combinações texto/fundo requer validação visual e de contraste; a paleta evita fundos claros, mas não garante todas as combinações.
- Comportamento de rolagem e popup com teclado virtual varia entre browsers móveis; validar em iOS/Android reais.

## Testes e validação

- `src/lib/markdownEditorLib.test.js`: roundtrip Markdown e hidratação com IDs de parsing diferentes; não altera conteúdo legado.
- `src/models/__tests__/plan.test.js`: regressão da suíte existente de modelo de planejamento.
- `src/components/__tests__/MarkdownEditor.test.js`: interação com cores, estado de seleção, reset e payload de salvar.
- `src/pages/__tests__/NoteEditor.test.js`: integração com `useStored`, salva cores, fecha o editor e confirma a restauração ao reabrir.
- `src/lib/markdownEditorLib.test.js` cobre o sidecar e sua normalização por `createPlanItem`; `src/lib/__tests__/backup.test.js` verifica a preservação no export/restore.
- **Executado nesta continuação:** teste integrado confirma salvar/fechar/reabrir em `useStored`; `npx vitest run src/components/__tests__/MarkdownEditor.test.js src/pages/__tests__/NoteEditor.test.js src/lib/markdownEditorLib.test.js src/models/__tests__/plan.test.js src/lib/__tests__/backup.test.js` — 55 testes passaram; `git diff --check` passou.
- Pendente fora de automação: avaliação visual em aparelhos, orientação horizontal, teclado virtual/safe areas e contraste em combinações reais. Não iniciei servidor nem fiz screenshots.

## Registro das três passagens

1. **Passagem 1 — 26/11/2026, aproximadamente 17:54–17:56:** inspeção de arquitetura, escolha do sidecar `noteBlockStyles`, início da integração ao modelo, parser e controles; primeira execução focalizada apontou problema no teste (cliques no nó removido após rerender), a ser corrigido/verificado na revisão seguinte.
2. **Passagem 2 — 26/11/2026, aproximadamente 17:58–18:00:** releitura do modelo, consumidores de `notes`, hooks de armazenamento e contratos de backup/importação. Corrigido teste que reutilizava referência DOM após render; acrescentada confirmação de reset independente, tratamento de cor também nas células da tabela, limite agregado do sidecar, remoção do sidecar quando o editor de tarefas substitui `notes`, e relação acessível (`aria-expanded`/`aria-controls`) entre handle e menu. Ajustados overflow/targets dos seletores no mobile. Testes focalizados (29) e `git diff --check` passaram; inspeção confirmou backup/importação preservando itens completos. Validação visual física e teste automatizado do backup permanecem pendentes.
3. **Passagem 3 — 26/11/2026, aproximadamente 18:02–18:04:** releitura final encontrou um caso real de perda: `createPlanItem` normaliza `notes` com `trim()` e o parser divide novas linhas, enquanto o sidecar inicial usava conteúdo bruto do estado. O teste reproduziu o problema; o sidecar agora é gerado contra os blocos do Markdown canônico, propagando a cor quando um bloco multiline é reparsado e mantendo tipo/conteúdo coerentes com a nota persistida. Acrescentado teste de visualização formatada, limites de tipo/valor e refinada a herança da cor em negrito sem alterar o estilo padrão. Suites focadas (31 testes) e `git diff --check` passaram; aparelhos e ciclo manual com `useStored` continuam pendentes de validação visual/integrada.
