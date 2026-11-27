# Plano de implementação: barra mobile do editor Markdown

## Objetivo

Tornar a barra de estilos da nota de tarefa rápida e confiável em telas pequenas, mantendo edição local-first, seleção do texto, teclado virtual, desktop e os contratos atuais do Markdown.

## UX proposta

- Expor uma barra de ações compacta, com alvos de toque adequados e comandos mais usados ao alcance do polegar.
- Agrupar formatação de bloco e formatação inline; manter comandos secundários acessíveis sem ocultar estado ou exigir precisão de toque.
- Permitir rolagem horizontal ou expansão controlada quando não houver largura; não deixar ações essenciais cortadas sem indicação.
- Ao aplicar estilo, conservar o bloco ativo, a seleção e o teclado virtual. Ações que criam conteúdo podem mover o foco para o novo conteúdo de forma explícita.
- Fechar/recolher a barra sem perder o rascunho. Em desktop, preservar densidade e comportamento existentes.

## Arquitetura existente

`NoteEditor` fornece os dados da tarefa e persiste alterações por `useStored`/`setPlanItems`; `MarkdownEditor` mantém blocos, foco, histórico, autosave e a UI. `insertMarkdown` substitui a seleção da textarea ativa ou recupera a última seleção guardada para navegação pelo teclado; depois repõe foco/intervalo no próximo frame. A barra fixa usa `.toolbar` e `.formatBar` em `MarkdownEditor.module.css`; o recuo do teclado é calculado com `visualViewport` e `--kb`, somado às safe areas. A barra inclui tipo/checklist, histórico, tabela, link, detalhes e fechar; o menu de tipo também oferece estilos inline e exclusão.

Não há componente separado de toolbar. `src/components/__tests__/MarkdownEditor.test.js` cobre seleção/foco em comandos de estilo, e `src/lib/markdownEditorLib.test.js` cobre parsing, serialização e URLs; layout/toque em aparelhos ainda não têm verificação automatizada.

## Delimitação do que já foi feito e do trabalho futuro

### Já feito

- O popup misto de comandos passou de `role=listbox` para `role=group`, pois seus botões não eram opções de uma lista selecionável.
- Os botões de escolha de estilo de bloco evitam roubar o foco no `mousedown`, alinhando-se aos comandos inline existentes e preservando seleção/teclado em interação por ponteiro.
- A opção de tipo atualmente ativa comunica `aria-pressed` nas opções visuais do menu.
- A abertura da barra e comandos clicados no seu interior evitam transferir foco no `mousedown`, conservando o teclado/cursor em interação por ponteiro; o acesso por teclado continua via `onClick`.
- A última seleção é guardada por bloco em foco e usada quando o foco já está no botão da toolbar; a formatação restaura o foco e o intervalo na textarea. O foco por handle sincroniza o bloco da seleção, e foco em campos fora do editor/toolbar invalida uma seleção antiga para não alterar notas por engano.
- Adicionado teste React de interação cobrindo formatação de seleção após foco passar ao comando da toolbar.
- Adicionado indicador `:focus-visible` para comandos da barra e do popup.
- Em telas até 600px, a barra agora prioriza tipo do bloco e formatação inline; desfazer/refazer, checklist, tabela, link, detalhes e fechamento ficam no menu expansível "Mais ações".
- A seleção de tipo continua em um painel separado; estilos inline não aparecem duplicados nesse painel no mobile. Menus têm altura máxima e rolagem própria em telas baixas.
- O layout desktop, persistência, modelo Markdown, autosave e cálculo do teclado/viewport foram preservados.

### Trabalho futuro

- Validar manualmente em larguras estreitas, orientação horizontal, teclado iOS/Android e desktop; ajustar se houver sobreposição ou rolagem inesperada.
- Expandir os testes de interação para fechar/reabrir, seleção de tipo, foco após ações secundárias e navegação assistiva; a cobertura atual não mede layout/toque.
- Avaliar se a barra deve ser uma região semântica com nome, se o botão de abrir deve expor estado expandido de ponta a ponta e se o fechamento retorna foco de modo previsível.

## Etapas de implementação

1. Mapear ações, prioridade, estados disabled e dependências de foco; concluído.
2. Definir hierarquia mobile compacta e menu expansível de ações secundárias; concluído.
3. Implementar layout responsivo com alvos de toque e preservar a apresentação desktop; concluído, pendente validação visual em aparelhos.
4. Preservar foco/seleção em comandos e manter `visualViewport`/safe area existentes; implementado, pendente verificação real com teclado virtual.
5. Cobrir seleção e abertura do menu secundário com testes de componente; parcialmente concluído.
6. Verificar larguras pequenas, tablet e desktop; testar teclado aberto/fechado, safe areas, rotação e navegação por teclado/leitor de tela; pendente.

## Critérios de aceitação

- Nenhum comando essencial fica inacessível ou encoberto em viewport móvel estreita.
- Alvos de toque são confortáveis; grupos e overflow são compreensíveis visual e semanticamente.
- Em telas estreitas, tipo, negrito, itálico, sublinhado e tachado ficam na faixa principal; comandos secundários ficam acessíveis no menu expansível.
- Aplicar estilo ao texto selecionado conserva seleção e cursor; o conteúdo continua editável sem reabrir manualmente o teclado.
- Fechar/abrir a barra não descarta conteúdo nem interfere no autosave local.
- Teclado virtual, `visualViewport`, safe areas e rotação não cobrem barra nem bloco ativo.
- Desktop mantém comportamento e apresentação sem regressão.
- A navegação por teclado tem foco visível, ordem coerente, labels e estado expandido/selecionado corretos; há suporte a `prefers-reduced-motion` se forem introduzidas animações.
- Testes de interação, serialização e `git diff --check` passam.

## Acessibilidade

Usar semântica que corresponda a ações, não `listbox` para botões de comando. Todos os ícones devem ter nomes acessíveis; controles precisam de foco visível, ordem de tabulação previsível, estados disabled/expanded/pressed corretos e alvo de toque de pelo menos 44 CSS px quando viável. Não depender apenas de cor. Ao abrir/fechar popup, preservar foco contextual e não criar armadilha; validar leitor de tela e zoom/reflow.

## Teclado virtual e safe areas

Manter a origem da medida em `visualViewport` e o fallback atual quando indisponível. Somar `env(safe-area-inset-bottom)` uma única vez, evitar dupla compensação do teclado, acompanhar resize/scroll e validar em iOS e Android reais/emuladores. Com teclado oculto, usar safe area inferior; em landscape e telas baixas, limitar altura do popup e permitir rolagem. Não usar apenas altura da janela layout como proxy do teclado.

## Riscos e mitigação

- `mousedown` e `pointerdown` diferem entre mouse, toque e teclado: validar sequência real de eventos e manter `onClick` utilizável por teclado.
- Atualização do bloco e callbacks de foco assíncronos podem operar sobre seleção antiga: manter IDs estáveis e validar o contexto antes de restaurar foco.
- `visualViewport` tem diferenças entre browsers e safe area pode ser compensada duas vezes: testar aparelhos/rotacionar antes de fechar a implementação.
- Encurtar a barra pode esconder comandos frequentes: medir alcance e tornar overflow/expansão explícitos, sem refatoração ampla.
- Alterar semântica do menu pode impactar leitores de tela; validar grupo de comandos com navegação linear e teclado.

## Testes e validação planejados

- `npx vitest run src/lib/markdownEditorLib.test.js` para os contratos Markdown existentes.
- `npx vitest run src/components/__tests__/MarkdownEditor.test.js` cobre seleção/foco e invalidação de seleção antiga; ampliar para estados do popup, abrir/fechar e navegação assistiva.
- `git diff --check` após mudanças.
- Verificação visual manual em mobile estreito, tablet, desktop, portrait/landscape, teclado aberto/fechado e safe areas permanece pendente; não substituir isso por build em mudança somente CSS.
- Regressão de persistência local e salvar/fechar em `NoteEditor`; não exigir conectividade remota.

## Registro das cinco passagens

1. **Passagem 1 — 26/11/2026, aproximadamente 17:35 (iniciada):** revisão do foco em seletores do popup; corrigida a semântica de `listbox` inadequada para grupo de botões, preservação de foco em ações de estilo por ponteiro e indicação de foco visível. Próxima revisão exige nova leitura do estado.
2. **Passagem 2 — 26/11/2026, aproximadamente 17:39:** releitura confirmou que `mousedown` cobre as duas famílias de estilos e a ação destrutiva não altera a navegação; `aria-pressed` foi acrescentado às opções selecionáveis, refinamento de acessibilidade sem mudar domínio ou persistência. `git diff --check` passou; nenhuma regressão identificada nesta rodada.
3. **Passagem 3 — 26/11/2026, aproximadamente 17:41:** releitura do estado confirmado; a abertura da barra e os cliques nos comandos agora preservam foco/cursor e não devem dispensar o teclado mobile. Mantidos criação de bloco e foco explícito definido pelas ações existentes. Sem mudanças de layout ou persistência nesta rodada.
4. **Passagem 4 — 26/11/2026, aproximadamente 17:45:** revisão encontrou que formatação inline dependia de `document.activeElement` ser textarea, logo não funcionava por teclado depois de tabular até a toolbar. Registro por bloco, recuperação do destino e restauração de foco/seleção implementados; teste focado passou após ajustar o ciclo de `act` no harness. Também verificado o caso de abrir menu de outro bloco via handle; referência sincronizada.
5. **Passagem 5 — 26/11/2026, aproximadamente 17:49:** releitura do diff e testes identificou risco de reutilizar seleção de nota depois de focar título ou outro campo. A seleção agora é invalidada ao sair dos campos do bloco, preservada ao passar pela toolbar/acionador e o novo teste cobre essa regressão. Limpeza de handlers duplicados; suite focalizada com 6 testes e diff check concluídos sem falhas.
