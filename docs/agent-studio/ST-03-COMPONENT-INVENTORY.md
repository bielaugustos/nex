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
