# ST-05 — Protocolo de aceite mobile e acessibilidade

Base 3443d524ab0d4bb4d66694ec49ec8129f1f7075c. PR #39 integrado; workflows do head aprovados: NEXO security review https://github.com/bielaugustos/nex/actions/runs/49461646088; NEXO quality https://github.com/bielaugustos/nex/actions/runs/49461645890. Preparação documental, não liberação de ST-05.

## Ambiente e registro
Usar perfil de teste isolado, exclusivamente dados sintéticos, Safari iOS e PWA instalada quando disponível; registrar versão, dispositivo, viewport, tema, modo online/offline, commit, resultado e evidência sem dados pessoais. Não apagar armazenamento de perfil real. Repetir em claro/escuro, retrato/paisagem quando aplicável. Marcar não executado se indisponível.

| ID | Procedimento | Resultado esperado | Estado |
|---|---|---|---|
| M01 | Abrir Notas, acionar ícone Links | ícone visível, nome acessível, destino correto | pendente |
| M02 | Digitar nota sintética, selecionar trecho, expandir/recolher | valor e seleção preservados, sem submissão involuntária | pendente |
| M03 | Registrar sessão de leitura, abrir reflexão, editar e salvar | nota e vínculo preservados, teclado não cobre ação | pendente |
| M04 | Abrir/fechar biblioteca, vínculo de livro e drawers de tarefa | foco coerente, scroll restaurado, fechamento previsível | pendente |
| M05 | Navegar Foco, Regras, Notas, Vagas, tarefas | sem sobreposição de safe area, rótulos legíveis | pendente |
| M06 | VoiceOver e teclado externo: navegar controles e diálogos | nomes, estados e ordem de foco compreensíveis | pendente |
| M07 | Instalar PWA, abrir online, desligar rede e recarregar | shell e dados sintéticos disponíveis; falhas remotas explícitas | pendente |
| M08 | Exportar backup sintético, cancelar importação, restaurar em perfil isolado | cancelamento sem escrita; restauração sem perda/duplicação | pendente |
| M09 | Editar nota Markdown com acentos e emoji, reabrir | texto e formatação preservados | pendente |
| M10 | Alternar temas e ampliar texto | contraste e controles legíveis, sem corte impeditivo | pendente |

## Aceite
Registrar pass/fail/not-run por caso; falhas de perda de dados, isolamento ou navegação impeditiva bloqueiam aceite. Não declarar conformidade WCAG por este checklist. ST-03/04 e ST-01/02 ainda requerem revisão; NX-02/03 e KI permanecem bloqueados conforme roadmap. Nenhuma execução manual ou alteração funcional neste PR. CI pendente. Rollback: fechar ou reverter PR.

## Smoke de regressão de Leituras (pré-aceite, 2027-01-02)

O script opcional `scripts/checks/verify-reading-offline-browser.mjs` serve exclusivamente a build local em loopback, usa um contexto descartável de Chromium com 25 notas sintéticas, e verifica o fluxo Hoje → Leituras → Notas nos modos modal (390×844) e drawer (375×620). O teste usa gesto touch via CDP, confirma que a última nota é alcançável e que o documento não rola, testa minimizar/expandir e fechar/reabrir, verifica recarga offline com SW e precache, e compara as notas antes/depois. Não usa dados reais, produção nem permissões adicionais.

Ele revelou que o botão Fechar Leituras podia ficar encoberto pelo ArcNav (camada 1400). A correção restringe a elevação da camada ao modal da biblioteca, sem alterar a navegação fora dele ou a camada dos demais modais. O teste não força clicks nem ignora interceptação.

### Execução local

Use Node 22.12+ da série 22, sem variáveis de ambiente/credenciais de produção. A ferramenta de teste pode ser instalada fora do repositório; não modifica package.json/lockfile do NEXO.

```sh
npm ci
npm run build
TOOLS="$(mktemp -d)"
npm install --prefix "$TOOLS" --no-save playwright-core@1.66.1
"$TOOLS/node_modules/.bin/playwright-core" install chromium
NEXO_PLAYWRIGHT_MODULE="$TOOLS/node_modules/playwright-core/index.mjs" \
  node scripts/checks/verify-reading-offline-browser.mjs
```

Se o ambiente já fornece Chromium, defina `NEXO_CHROMIUM_EXECUTABLE` com o caminho absoluto do executável. Não use a sessão ou perfil de navegador do proprietário; o script cria contextos limpos. O teste de navegador foi executado com Playwright Core 1.66.1 e Chromium headless (binário de @sparticuz/chromium 158.0.1 provisionado externamente). Os testes no Vitest cobrem ordenação, seleção, notas de outros livros, minimizar/expandir e preservação da fonte.

O smoke não equivale a teste físico de Safari/WebKit ou instalação/atualização da PWA no iPhone. O teste manual previsto neste protocolo continua obrigatório; não liberar ST-05, NX-04 ou KI apenas com essa evidência.
