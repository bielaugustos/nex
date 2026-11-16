# Brandbook — Nexo

Referência viva do design system encontrado no repositório, auditado em 14/11/2026. Registra padrões confirmados e separa inferências de recomendações.

## 1. Identidade visual encontrada

- **Confirmado:** interface predominantemente escura, com fundo preto, superfícies grafite, texto claro e acento laranja; há sombras deslocadas e destaques superiores translúcidos em controles selecionados. Evidência: src/styles/mainBase.css:1-30, 79-106, 208-249.
- **Confirmado:** o produto é organizado em cinco áreas principais — Foco, Regras, Notas, Vagas e Links — com navegação principal acessível e estado ativo. Evidência: src/components/BottomNav.jsx:5-12, 57-91.
- **Confirmado:** a marca gráfica usa paleta amber do Tailwind no SVG, não coral. Evidência: public/logo.svg:3-31.
- **Não comprovado:** Sunrise Coral como direção oficial. O termo não foi encontrado no código, assets ou documentação consultados; não é token nem regra deste brandbook.
- **Inferido:** o tratamento de controles ativos e sombras sugere uma linguagem neo-brutalista contida, mas esse nome não é uma decisão documentada.

## 2. Princípios visuais

1. Priorizar foco e legibilidade em superfícies escuras.
2. Usar laranja para ação, progresso e seleção, sem depender apenas da cor para comunicar estado.
3. Manter hierarquia compacta: rótulos pequenos, títulos claros e grupos com separadores discretos.
4. Preservar feedback tátil/visual por deslocamento de sombra em hover e active.
5. Respeitar o fluxo mobile-first e safe areas.

## 3. Mapa de tokens e padrões

### Cores semânticas

Fonte principal: src/styles/mainBase.css:1-22.

| Papel | Token | Valor confirmado | Uso observado |
|---|---|---|---|
| fundo | --color-bg | #000000 | shell, body e PWA |
| superfície | --color-surface | #1e1e1e | cards/dialogs |
| texto principal | --color-text | #e5e5e5 | conteúdo |
| texto secundário | --color-text-secondary | #8a8a8e | labels, metadados |
| acento | --color-accent | #ff7015 | ações, foco, progresso |
| perigo | --color-danger | #ef4444 | exclusão/erro destrutivo |
| borda | --color-border | #3a3a3a | divisores e controles |
| borda forte | --color-border-strong | #4a4a4a | handle/progressão |
| nav alternativa | --color-nav-bg-alt | #121212 | áreas da navegação |

**Confirmado:** há também valores hardcoded próximos, como #121212, #2c2c2e, #232325, #ff701f, #ffa76e, verdes, azul e roxo de modos. Eles são variantes locais, não uma escala semântica unificada.

**Recomendação futura, incremental:** quando houver decisão de manutenção, mapear variantes repetidas para tokens sem trocar as cores atuais. Não consolidar Sunrise Coral sem decisão de produto.

### Tipografia

- **Confirmado:** família global DM Sans, fallback sans-serif; mainBase.css:2, 24, 30.
- **Confirmado:** títulos e labels variam de 9–26px; corpo de telas costuma ser 10–12px; títulos de modal podem chegar a 24px. Exemplos: mainBase.css:39-46, 249-260; mainRest.css:13, 47.
- **Confirmado:** line-height recorrente de 1.2, 1.4–1.5; pesos 400, 600, 700 e 800 aparecem conforme hierarquia.
- **Não comprovado:** carregamento externo ou arquivo local de DM Sans; não há @import de fonte visível na auditoria.

### Espaçamento e responsividade

- **Confirmado:** padding de conteúdo 30px 24px, mais safe-area inferior: mainBase.css:34; escala recorrente inclui 6, 8, 10, 12, 14, 16, 20, 24, 28, 32 e 38px.
- **Confirmado:** gutters responsivos: 24px mobile, 32px a partir de 640px, 40px a partir de 1024px e 48px a partir de 1440px; shells 430/640/960/1120px: responsive.css:2-15.
- **Inferido:** a escala é prática e recorrente, porém não existe token de spacing formal.

### Radius e superfícies

- **Confirmado:** radius pequenos 4–12px para controles; 14–18px para tiles/cards; 20–25px para superfícies maiores; 26px para drawers; 32px para cards de vagas. Evidências: mainBase.css:79, 91, 249, 720; mainBase.css:914-923; focusSettingsDrawer.css:1-3.
- **Inferido:** radius diferencia controle, card e container, mas os valores não estão tokenizados.

### Ícones

- **Confirmado:** biblioteca @phosphor-icons/react, declarada em package.json e usada em BottomNav.jsx, Modal.jsx, RuleCard.jsx, Toast.jsx e TaskDetailsDrawer.jsx. Pesos regular, bold e fill são usados conforme estado.
- **Confirmado:** navegação usa ícones de 20px; ações usam aproximadamente 12–20px; botões têm labels visíveis ou aria-label/title quando icon-only.
- **Risco:** há cores de ícone e símbolos inline em alguns componentes; recomenda-se manter Phosphor como fonte única para novos ícones.

## 4. Componentes e padrões reutilizáveis

- **BottomNav:** navegação horizontal com rolagem, fade nas bordas, teclado por setas/Home/End, aria-current e ação de adicionar; src/components/BottomNav.jsx:13-103; estilos em mainBase.css:994-998 e responsive.css:7-15.
- **Modal:** overlay, dialog, drawer, handle, fechamento por botão e label acessível; src/components/Modal.jsx:4-36; base em mainBase.css:880-928.
- **Toggle:** checkbox nativo com label acessível; src/components/Toggle.jsx:3-16.
- **Toast:** variantes de status, lembrete e evento com live region; src/components/Toast.jsx:20-102.
- **RuleCard/StatCard/JobCard:** padrões de item, métrica e vaga; src/components/RuleCard.jsx, StatCard.jsx, JobCard.jsx; estilos base em mainBase.css:79-106, 249-260, 712-744.

## 5. Cards, navbar e overlays

### Cards

Cards variam intencionalmente por contexto: regras podem ser transparentes e separadas por linha; métricas usam superfície e radius 16px; vagas usam borda, superfície e radius 32px. Evitar criar um Card genérico até que dois padrões realmente compartilhem estrutura e comportamento.

**Finding MEDIUM — duplicação visual:** mainBase.css:79-106, mainBase.css:249-260 e jobPortal.css:1 repetem superfícies, radius, gaps e tipografia sem tokens comuns. Impacto: ajustes futuros podem divergir. Correção sugerida: documentar primeiro os papéis; depois extrair apenas tokens comprovadamente compartilhados.

### Navbar

A navbar é acessível, tem 5 labels, área de toque ampliada e rolagem mobile. O botão de adicionar é icon-only, mas possui aria-label contextual. A indicação ativa usa aria-current, ícone fill (exceto Links) e classe current.

**Finding LOW — consistência:** o item Links não recebe ícone fill no ativo (BottomNav.jsx:77-80), provavelmente intencional, mas deve ser validado visualmente para não enfraquecer o estado selecionado.

### Sheets, drawers e dialogs

- Dialog padrão: largura máxima 400px, max-height viewport menos 24px, radius 25px, padding 28px: mainBase.css:883.
- Drawer: largura viewport, altura máxima viewport menos 16px, radius inferior 26px, padding com safe area e animação de 280ms: mainBase.css:885-889.
- Handle: 42×4px, radius pill, borda forte: mainBase.css:891.
- Overlay fecha ao clicar fora no Modal; TaskDetailsDrawer também fecha com Escape, bloqueia scroll do body e move foco para o primeiro botão: Modal.jsx:16-17; TaskDetailsDrawer.jsx:55-77.
- Focus Settings é exceção específica e deve permanecer depois de mainBase.css: importação main.css:1-3; focusSettingsDrawer.css:1-92 redefine largura, padding, cores, close e layout.

**Finding HIGH — foco em drawers:** focusSettingsDrawer.css:15-16, 62-63 remove outline/box-shadow de vários inputs e botões de duração com !important. Impacto: pode ocultar indicador de foco por teclado. Correção futura: preservar :focus-visible explícito com outline de alto contraste, sem mover regras nem alterar a ordem de imports.

**Finding MEDIUM — variação hardcoded:** focusSettingsDrawer.css:1-12 usa #1E1E1E, #8A8A8E, #121212 e #2B2B2B diretamente apesar dos tokens equivalentes. Impacto: risco de divergência temática. Correção futura: substituir gradualmente por tokens equivalentes, validando a cascata.

## 6. Dark mode e contraste

- **Confirmado:** não há seletor de tema claro/dark nem media query de color-scheme encontrada; o produto atual é essencialmente dark-only.
- **Confirmado:** foco global existe para links, botões, inputs, selects e summary: mainRest.css:568-569; reduced motion global existe em mainRest.css:575.
- **Confirmado:** feedback também usa texto, labels, bordas, aria-live e estados sem depender somente de cor (Toast.jsx:20-102, TaskDetailsDrawer.jsx:101-116).
- **Finding HIGH — contraste:** --color-text-secondary: #8a8a8e é usado em fonte pequena (9–12px) sobre superfícies escuras em muitos locais (mainBase.css:3-5). A conformidade WCAG não foi medida nesta auditoria; validar combinações reais, sobretudo labels e placeholders.
- **Finding MEDIUM — estados:** estados de modo usam laranja, verde, azul, roxo e rosa (mainBase.css:287-300; RadialFocusTimer.jsx:10-16). Manter nome/label/outline além da cor, especialmente em gráficos e seleção.
- **Não comprovado:** modo claro, alto contraste ou tokens de tema alternativo.

## 7. Transições e movimento

- **Confirmado:** easing recorrente cubic-bezier(.22,1,.36,1); transições rápidas variam entre .12s e .25s, mudanças de cor .2–.45s e drawers .28s. Exemplos: mainBase.css:30, 276-300, 885-891; mainRest.css:549-575.
- **Confirmado:** há prefers-reduced-motion: reduce global em mainRest.css:575 e ajustes específicos do timer em mainBase.css:350-354.
- **Finding LOW — governança:** muitos arquivos de estilo possuem transições locais com durações distintas. Recomendação pequena: registrar 120ms, 200ms, 280ms e 450ms como escala documental antes de criar tokens, sem alterar animações existentes.

## 8. Findings priorizados

### CRITICAL
Nenhum risco crítico confirmado nesta auditoria documental.

### HIGH
1. Foco removido em controles do drawer — focusSettingsDrawer.css:15-16, 62-63 — acessibilidade por teclado — restaurar :focus-visible explícito.
2. Contraste de textos secundários pequenos — mainBase.css:3-5 e múltiplos usos — possível falha WCAG — medir combinações e elevar apenas papéis que falharem.

### MEDIUM
1. Cores e superfícies hardcoded no drawer — focusSettingsDrawer.css:1-12 — divergência futura — mapear para tokens equivalentes, preservando a cascata main.css:1-3.
2. Cards sem escala comum formal — mainBase.css:79-106, 249-260, 720 e jobPortal.css:1 — duplicação e manutenção — documentar papéis e extrair tokens somente com dois usos claros.
3. Variação de estados por cor — mainBase.css:287-300, RadialFocusTimer.jsx:10-16 — risco de informação cromática isolada — reforçar label, ícone ou outline.

### LOW
1. Links com peso de ícone diferente no ativo — BottomNav.jsx:77-80 — possível inconsistência — confirmar intenção em revisão visual.
2. Durações sem escala declarada — mainBase.css:30, 276-300, mainRest.css:549-575 — menor previsibilidade — registrar escala sem redesign.

## 9. Oportunidades de reutilização

1. **Tokenização incremental de superfície, texto, borda e acento:** já existem 17 tokens em mainBase.css:1-22; risco baixo se apenas substituir duplicatas exatas.
2. **Primitiva de close button:** Modal, drawers de foco, rotina e sessão repetem regras; risco médio por especificidade e pela exceção focusSettingsDrawer.css. Consolidar só após inventário de variantes.
3. **Primitiva de feedback:** Toast, rule prompt e notification toast compartilham live region, superfície e ação; risco médio porque têm contratos e densidades diferentes. Compartilhar tokens, não necessariamente markup.
4. **Escala responsiva de shell/gutter:** já centralizada em responsive.css:2-15; deve ser mantida como fonte de verdade.

## 10. Exemplos de uso aprovados

- Ação primária: usar --color-accent, texto escuro e, quando aplicável, sombra deslocada; exemplo mainBase.css:476-484.
- Campo: usar label textual, input em superfície escura e :focus-visible com outline de acento; exemplos mainBase.css:896-908 e mainRest.css:7.
- Drawer: usar Modal com variant drawer, handle, fechamento nomeado, safe area e rolagem interna; não recriar overlay sem necessidade.
- Navegação: usar BottomNav, labels visíveis, aria-current e keyboard navigation; não comunicar estado apenas por ícone.
- Vaga/regra/métrica: reutilizar os componentes existentes e respeitar a variação contextual documentada, em vez de impor um card único.

## 11. Limites e decisões que exigem produto

Não alterar globalmente paleta, fonte, radius ou densidade; não oficializar Sunrise Coral; não criar modo claro; não trocar Phosphor; não consolidar todos os cards em uma abstração; não mover CSS entre mainBase.css, focusSettingsDrawer.css e mainRest.css; e não modificar persistência, domínio ou fluxo local-first para resolver findings visuais.

## 12. Validação e limitações

Auditoria feita por leitura de código, estilos, componentes, assets, package manifest, README e documentação disponível. Foram consultados especialmente src/styles/main.css, mainBase.css, focusSettingsDrawer.css, mainRest.css, responsive.css, componentes de navegação/modal/card/toast e public/logo.svg.

Não foram executados build nem testes, conforme solicitado. Não foi feita captura visual em servidor/Playwright nem medição automatizada de contraste; por isso findings de contraste, foco efetivo em cada variante e responsividade extrema precisam de validação visual posterior.
