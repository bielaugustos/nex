# ST-03 — Inventário inicial de componentes

Base 62402c493dcf0bcc364b81ab7d86c425415f27bc. Auditoria seletiva por leitura remota; não é inventário exaustivo. Nenhum PR aberto antes da branch.

## Gate de entrada
PR #26 integrado. Quality #40 (49435069839, job 152169762643): infraestrutura, instalação, estática, 677/677 testes em 112 arquivos e build aprovados; 12,79s, 96 entradas precache (4432,44 KiB). Security #38 (49435069792, job 152169762384): root/runtime/server zero alertas, sem erro. DEP0169 permanece. Causa das falhas #25 desconhecida. Evidência do head #26, não execução pós-merge da main. ST-02 automatizado aprovado; aceite manual pendente.
- https://github.com/bielaugustos/nex/actions/runs/49435069839
- https://github.com/bielaugustos/nex/actions/runs/49435069792

## Inventário observado
| Área | Arquivos e evidência | Risco / proposta |
|---|---|---|
| Diálogos | src/components/Modal.jsx e NewFocusModal.jsx têm role dialog, aria-modal e tratamento Escape próprios; Focus, Habits e Diary importam Modal | P1: comparar foco, retorno de foco, fechamento e scroll antes de extrair comportamento comum |
| Formulários | FinishSessionDialog.jsx contém textarea nativo; ExpandableTextarea.jsx encapsula textarea e controles de expansão | P1: comparar contratos e preservar edição, seleção e valor; não substituir indiscriminadamente |
| Editor | MarkdownEditor.jsx usa CSS module, textbox, textarea e menus próprios; NoteEditor.jsx importa editor e blocksToMarkdown | P0: preservar serialização, seleção, histórico e conteúdo; excluir de refatoração genérica inicial |
| Navegação | App.jsx usa ArcNav/index.tsx; Diary.jsx importa GlassLinksIcon de BottomNav.jsx; ArcNav.module.css usa posicionamento fixo e safe-area | P1: separar glifos reutilizáveis de navegação somente após mapear consumidores; testar toque e safe-area |
| Estilos | Diary importa diaryWorkspace.css; Focus importa onboarding31_1.css; ArcNav e MarkdownEditor usam CSS modules; ExpandableTextarea usa CSS próprio | P2: mapear tokens e cascata antes de unificar; coexistência não comprova duplicação |
| Dados | App.jsx usa useNexo, useStored e rotas de notas/páginas | P0: não alterar persistência, backup ou contratos de dados durante padronização |

## Ordem proposta ST-04 (não autorizada por este documento)
1. Inventariar consumidores e contratos completos, tokens, sheets/drawers e variantes; resolver caminhos não encontrados (BookLibrarySheet e EditSessionDialog não recuperados no caminho src/components).
2. Consolidar glifos e controles pequenos, com testes de contrato e comparação visual.
3. Consolidar primitivas de diálogo somente após testes de foco, Escape, scroll e teclado.
4. Avaliar campos expansíveis por contexto; manter editor Markdown separado.
5. ST-05: Safari/iOS, teclado, toque, temas, offline, backup sintético e regressão visual.

## Limites e aceite
Não foi possível enumerar toda a árvore ou confirmar duplicações de CSS/tokens; nenhum teste local ou manual executado. Inventário inicial não encerra ST-03; ST-04 e KI continuam bloqueados até inventário completo e aceites aplicáveis. Nenhuma mudança funcional, dependência, schema ou workflow. Rollback: fechar PR antes do merge.


## Complemento — contratos observados após PR #27
Base ba8e7f81bd9c231622bfbab2fc91c6561c9431a2; Quality #41 e Security #39 concluídos com sucesso (https://github.com/bielaugustos/nex/actions/runs/49436273752 e https://github.com/bielaugustos/nex/actions/runs/49436273991). Totais dos logs desta execução não recontados.

| Contrato | Evidência e requisito de preservação |
|---|---|
| Modal.jsx | Escape no elemento, scroll lock body/html, restauração de foco, animação opcional, dismissible, preferência persistida new-focus-presentation; não mudar API ou classes |
| NewFocusModal.jsx | Escape no document, foco inicial no input, fechamento por mousedown externo, onSave seguido de onClose; não substituir por Modal sem testes de equivalência |
| LinkSaveSheet.jsx | Já usa Modal, classe links-save-drawer, closeIcon caret e alerta de duplicidade; manter modelo de links e comportamento |
| ExpandableTextarea.jsx | value controlado, props encaminhadas, altura 116–240px recolhido e 300px–65% viewport expandido, aria-expanded; preservar valor e seleção; CSS usa --accent no foco |
| BottomNav.jsx / Diary.jsx | GlassLinksIcon exportado e reutilizado; diaryWorkspace.css depende de .top-nav-glass-links-icon; manter classe e SVG exatamente, inclusive reexport legado |
| ArcNav | CSS module, coordenadas e animação por custom properties; não alterar layout nesta primeira extração |
| Pages.jsx / NoteEditor.jsx | Ambos importam MarkdownEditor e blocksToMarkdown; preservar contrato de serialização |
| Links.jsx / FocusLinks.jsx | Compartilham links.css e modelo link; FocusLinks usa useStored; não tocar persistência |
| NewFocusDialog.jsx | Reutiliza DurationStepper, focusColors e focusIconOptions; não duplicar esses recursos |
| diaryWorkspace.css | Mistura tokens --color-* e cores fixas; não substituir globalmente sem comparação claro/escuro e contraste |

### Primeiro candidato ST-04
Extração estritamente mecânica de GlassLinksIcon para módulo próprio, com reexport em BottomNav e import direto em Diary. Preservar markup, classes, CSS, acessibilidade e API. Antes de editar, localizar consumidores/testes e confirmar ausência de dependência de código-fonte estático. Aceite: equivalência de renderização, testes existentes e novos de contrato quando aplicáveis, CI verde, validação visual iOS e temas. Rollback: reverter apenas PR da extração.

### Pendências
A árvore integral e consumidores indiretos não foram enumerados pela integração; inventário de sheets/drawers e tokens globais permanece incompleto. Não declarar ST-03 verified nem liberar ST-04/KI integralmente. Nenhuma refatoração nesta entrega. Validação manual não executada.

## Reconciliação posterior
Ver [ST-03/04](ST-03-04-RECONCILIATION.md) para entregas integradas e pendências; inventário seletivo permanece incompleto.
