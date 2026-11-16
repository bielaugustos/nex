# Relatório do Arqueólogo do Nexo

Atualizado em 2026-11-14 após a auditoria do repositório, a atualização do
README e a criação do primeiro núcleo executável do assistente offline.

## Resumo executivo

O Nexo é uma PWA React/Vite local-first com cinco áreas: Foco, Regras,
Notas, Vagas e Links. O núcleo de foco, regras, notas, planejamento, backup e
PWA funciona localmente. Supabase, conta, comunidade, moderação e Web Push
continuam opcionais e dependem de infraestrutura externa.

O README agora representa esse estado. O assistente offline possui um fluxo
determinístico executável em `src/lib/offlineAssistant.js`: interpretar,
extrair campos, pré-visualizar, confirmar e executar por adapters locais. O
primeiro recorte grava focos planejados, notas e regras; não inicia o timer e
não acessa Vagas.

## Histórico consolidado

- `2515c8b` (2026-10-28): redesign da tela de Foco.
- `8f03399` (2026-10-30): ciclos e planejamento.
- `6605b88` (2026-11-02): estrutura de registros em Notas.
- `b49f6e8` e `109a102` (2026-11-07): atualização PWA, timeline e flashcards.
- `c2b89fb` e `1d8f759` (2026-11-12): Focus Home, carreira e remoção de duplicidades.
- `25a6d5e`, `b75b00d`, `eaf5f75` e `6f3b497` (2026-11-13): navbar, responsividade,
  Notas e ajustes finais da tela de Foco.

O commit `b75b00d` menciona três tabs, mas o código atual mantém cinco áreas em
`src/App.jsx:13-17`; a decisão foi parcialmente substituída.

## Mapa de recursos

| Recurso | Implementação principal | Estado |
|---|---|---|
| Foco, timer e ciclos | `src/pages/Focus.jsx`, `src/lib/focusClock.js`, `src/lib/focusCycle.js` | Ativo |
| Regras simuladas | `src/pages/Habits.jsx`, `src/models/habit.js`, `src/store/NexoContext.jsx` | Ativo |
| Notas e diário | `src/pages/Diary.jsx`, `src/components/DiaryNotes.jsx`, `src/lib/diaryEntries.js` | Ativo |
| Planejamento | `src/components/FocusPlanner.jsx`, `src/models/plan.js`, `plan-items` | Ativo |
| Links e flashcards | `src/pages/Links.jsx`, componentes/modelos de flashcards | Ativo |
| Vagas locais | `src/pages/Jobs.jsx` e modelos de jobs | Ativo |
| Feed comunitário, conta e moderação | `Jobs.jsx`, `AccountWorkspace32_3_3.jsx`, `JobModeration.jsx` | Parcial/opcional |
| Web Push | `src/lib/webPushClient.js`, `server/index.mjs` | Experimental/opcional |
| Assistente offline | `src/lib/offlineAssistant.js` | Núcleo executável; UI ainda pendente |
| Assistente offline especificado mas não integrado | painel React, edição, adiamento, consulta e exclusão | Parcial |

## Divergências documentação/código resolvidas

- `readme.md` não dizia mais que havia cinco áreas; agora lista Foco,
  Regras, Notas, Vagas e Links.
- O README não tratava conta, Supabase, sincronização e Push como camadas
  opcionais; agora separa modo local de infraestrutura externa.
- O README agora distingue gestão/publicação de vagas de candidatura externa.
- `docs/assistente_offline_nex.md` agora registra o núcleo executável e seu
  limite atual: foco vira item planejado em `plan-items`, não sessão iniciada.

## Assistente offline: fluxo implementado

`parseOfflineCommand` suporta:

- `focus.create`: título, data relativa, horário e duração;
- `note.create`: título opcional e corpo literal entre aspas;
- `rule.create_focus_start_confirmation`: mensagem literal, gatilho
  `focus_start` e ação `reminder`.

`confirmOfflineDraft` bloqueia execução sem prévia pronta. `executeOfflineDraft`
exige confirmação, chama somente o adapter da intenção e retorna erro
explícito. `createOfflineAssistantAdapters` usa `createPlanItem`,
`createDiaryEntry`, `createRule` e os setters existentes. O identificador
determinístico evita repetição no mesmo adapter.

Próxima implementação: painel acessível em Foco/Notas/Regras, perguntas para
campos ausentes, seleção inequívoca de registros e operações de consulta,
edição, adiamento e exclusão.

## FocusHome: testes e pontos de atuação

### Testes existentes

1. `src/components/focusHome.test.js`
   - estado vazio com `focus-home-empty` e métricas;
   - métricas com sessões e ausência do seletor legado `focus-home-banner`;
   - ocultação do hero durante sessão ativa;
   - tolerância a sessões, modos e props corrompidos ou listas grandes.
2. `src/lib/focusHome.test.js`
   - saudação por horário;
   - sessões não revisadas;
   - progresso e normalização da meta diária;
   - resumo de atividades;
   - sessões recentes;
   - primeiro nome e formatação de horas;
   - listas grandes, timestamps inválidos e dados malformados.

### Onde atuar se a falha voltar

- Falha de markup, hero, carousel ou estado ativo:
  `src/components/FocusHome.jsx` e
  `src/components/FocusHomeMetrics.jsx`.
- Falha de métricas, saudação, atividades ou sessões recentes:
  `src/lib/focusHome.js` e `src/components/FocusHomeActivities.jsx`.
- Falha causada por dados de sessão:
  `src/lib/analytics.js`, `src/store/NexoContext.jsx` e o contrato de
  `sessions` em `src/pages/Focus.jsx`.
- Falha exclusivamente visual/CSS:
  `src/styles/focusHome.css`, `src/styles/mainBase.css` e
  `src/styles/mainRest.css`; não corrigir o teste mudando apenas o seletor
  sem confirmar o contrato de UI.

### Estado atual

O resultado anterior de duas falhas no `FocusHome` não foi reproduzido no
working tree atual. A execução direcionada passou:

```text
3 arquivos, 20 testes aprovados
src/components/focusHome.test.js
src/lib/focusHome.test.js
src/lib/offlineAssistant.test.js
```

Portanto, antes de alterar `FocusHome`, comparar a falha com o DOM esperado e
com as alterações não commitadas; não há falha atual para corrigir nesses
testes.

## Invariantes

- Supabase é opcional; o modo convidado deve continuar funcional.
- Conta só monta estado privado após verificação de identidade.
- O timer usa `endAt` e tempo efetivo; pausas não criam sessões.
- Regras são simulações locais e seus eventos são deduplicados.
- Backups aceitam somente chaves e formatos validados.
- Falhas remotas não podem apagar ou transformar silenciosamente dados locais.
- Credenciais server-side não entram no bundle.
- `/api/push` permanece same-origin.
- O assistente não executa código arbitrário, não chama rede e não altera
  dados antes da confirmação.

## Lacunas

- Montar a UI do assistente e persistir rascunhos somente se necessário.
- Implementar seleção e confirmação para editar, adiar, excluir e consultar.
- Validar troca de contas no mesmo navegador.
- Validar feed comunitário, SQL e Web Push contra infraestrutura real.
- Separar ou marcar no README outras especificações ainda não implementadas.

## Escopo e limitações

Foram consultados README, instruções, documentação do assistente, páginas,
componentes, modelos, contexto, testes, scripts e histórico Git. Não foram
consultados segredos, valores de `.env` ou serviços externos. O working tree
já possuía alterações não commitadas, preservadas durante o trabalho.
