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
