# Assistente conversacional de perguntas do Nexo

## Status

**Proposta de desenvolvimento local — sem Supabase, sem API externa e sem uso do timer.**

Esta feature transforma o catálogo `docs/nexo-record-questionnaire.json` em uma experiência conversacional inspirada em assistentes financeiros com IA, como a Magie: o usuário conversa com um assistente simples, recebe cartões objetivos e atualiza informações por respostas naturais.

A inspiração está no modelo de interação — conversa curta, contexto persistente, perguntas guiadas e visão consolidada — e não na cópia de identidade visual, textos, marca ou implementação de terceiros.

## Objetivo

Permitir que o usuário:

1. Consulte o que cada função ou registro do Nexo representa.
2. Responda perguntas sobre suas regras, sessões, anotações, planos e revisões.
3. Atualize os campos documentados pelo WhatsApp simulado.
4. Visualize as respostas em um dashboard local.
5. Retome uma conversa interrompida sem perder o contexto.

O protótipo deve funcionar inteiramente no navegador, usando dados locais e um adaptador de conversa simulado. Ele não deve enviar mensagens reais, iniciar timer, controlar áudio, acionar regras ou sincronizar dados.

## Limites da primeira versão

### Incluído

- Interface de conversa simulando mensagens recebidas e enviadas.
- Cartões de perguntas gerados a partir de `nexo-record-questionnaire.json`.
- Seleção por coleção, por exemplo `diary-entries`, `sessions` ou `plan-items`.
- Respostas livres em texto.
- Respostas rápidas para ações previsíveis:
  - `Ver próxima pergunta`
  - `Responder`
  - `Editar resposta`
  - `Pular`
  - `Concluir registro`
- Atualização do `answer` no estado local.
- Histórico de mensagens persistido em `localStorage`.
- Dashboard com:
  - perguntas respondidas;
  - perguntas pendentes;
  - respostas por coleção;
  - registros mais recentes;
  - progresso da conversa;
  - última atividade.
- Dados de demonstração para permitir testar o fluxo sem conta.

### Fora do escopo

- WhatsApp real, Meta Cloud API, Twilio ou webhook.
- Supabase, banco remoto ou autenticação.
- Inteligência artificial externa ou chamadas para modelos pagos.
- Timer, pausa, descanso, sessão de foco ou automação de áudio.
- Execução de regras do sistema operacional.
- Envio de candidatura ou comunicação com empresas.
- Interpretação financeira real ou recomendações de investimento.
- Substituição das páginas atuais do Nexo.

## Conceito de produto

O assistente deve parecer uma camada de orientação sobre o Nexo, não um novo aplicativo independente.

### Personalidade

- Claro e objetivo.
- Acolhedor, sem excesso de informalidade.
- Faz uma pergunta por vez.
- Explica por que está perguntando.
- Nunca inventa uma resposta.
- Confirma alterações antes de finalizar.
- Não usa linguagem de promessa, diagnóstico ou decisão automática.

### Exemplo de abertura

> Olá! Posso te ajudar a documentar como você usa o Nexo.  
> Quer revisar suas anotações, sessões, planos ou regras?

### Exemplo de cartão

**Anotação · `entry-1`**

> O que esta anotação registra e por que ela deve ser preservada?

`[Responder]` `[Pular]` `[Ver campos]`

Após a resposta:

> Entendi: “Organiza minhas ideias antes de iniciar um projeto.”  
> Deseja salvar esta resposta nesta anotação?

`[Salvar]` `[Editar]` `[Cancelar]`

## Fonte de dados

O arquivo `docs/nexo-record-questionnaire.json` é a fonte declarativa do protótipo.

Cada coleção possui:

- `storage_key`: chave usada pelo Nexo.
- `table`: nome planejado para uma futura persistência remota.
- `record_kind`: lista ou singleton.
- `id_strategy`: regra para identificação.
- `question`: pergunta principal da coleção.
- `fields`: explicação dos campos.
- `records`: registros carregados para a sessão.

O protótipo deve aceitar dois modos:

### Modo catálogo

Usa as coleções mesmo quando `records` está vazio. Exibe perguntas e campos, permitindo testar o fluxo com registros fictícios.

### Modo dados locais

Lê as chaves `nexo_*` do `localStorage`, associa cada registro ao catálogo e cria cartões reais para as anotações, sessões, planos e demais dados não relacionados ao timer.

## Modelo local de conversa

```js
{
  id: 'conversation-uuid',
  status: 'active',
  selectedCollection: 'diary-entries',
  selectedRecordId: 'entry-1',
  currentQuestionIndex: 0,
  startedAt: 0,
  updatedAt: 0,
  messages: [
    {
      id: 'message-uuid',
      role: 'assistant',
      type: 'question-card',
      collection: 'diary-entries',
      recordId: 'entry-1',
      question: 'O que esta anotação registra e por que ela deve ser preservada?',
      createdAt: 0
    },
    {
      id: 'message-uuid-2',
      role: 'user',
      type: 'answer',
      collection: 'diary-entries',
      recordId: 'entry-1',
      answer: 'Resposta digitada pelo usuário.',
      createdAt: 0
    }
  ]
}
```

### Chaves locais sugeridas

- `nexo_assistant-conversation`: conversa ativa.
- `nexo_assistant-messages`: histórico de mensagens.
- `nexo_assistant-answers`: respostas por coleção e registro.
- `nexo_assistant-preferences`: preferências de exibição.

Essas chaves são exclusivas do protótipo e não devem substituir as chaves atuais do Nexo.

## Fluxo principal

### 1. Selecionar uma área

O usuário escolhe uma coleção:

- Anotações.
- Sessões.
- Planos.
- Revisões.
- Regras.
- Vagas.
- Objetivos.
- Modos de foco.
- Ciclos e descansos, apenas como histórico informativo.

Timer, estado corrente do timer e comandos de iniciar/pausar permanecem indisponíveis.

### 2. Selecionar um registro

Para coleções com registros, o assistente mostra:

- título ou nome;
- identificador resumido;
- data, quando disponível;
- status da resposta;
- botão para continuar.

Se não houver registros reais, o modo catálogo pode exibir um registro de demonstração claramente marcado como **Exemplo**.

### 3. Fazer uma pergunta

O assistente apresenta a pergunta da coleção e, opcionalmente, uma explicação curta do campo relacionado.

A pergunta deve ser respondida por texto. A primeira versão não deve tentar inferir ou editar automaticamente todos os campos estruturados.

### 4. Confirmar e salvar localmente

Depois da resposta, o assistente mostra um resumo e solicita confirmação. Somente após `Salvar` a resposta é gravada no estado local.

Uma resposta deve conter:

```js
{
  id: 'answer-uuid',
  collection: 'diary-entries',
  recordId: 'entry-1',
  question: 'Pergunta original',
  answer: 'Resposta do usuário',
  source: 'local-conversation',
  createdAt: 0,
  updatedAt: 0
}
```

### 5. Continuar ou concluir

Ao salvar, o usuário pode:

- responder a próxima pergunta;
- revisar outra coleção;
- abrir o dashboard;
- encerrar a conversa.

Ao encerrar, o estado recebe `status: "completed"` e a conversa continua disponível para consulta.

## Comandos conversacionais simulados

O adaptador local pode reconhecer comandos determinísticos, sem IA externa:

| Entrada | Ação |
|---|---|
| `ajuda` | Mostra as áreas disponíveis e comandos |
| `anotações` | Abre a coleção `diary-entries` |
| `sessões` | Abre a coleção `sessions` |
| `planos` | Abre a coleção `plan-items` |
| `revisões` | Abre a coleção `period-reviews` |
| `regras` | Abre a coleção `rules` |
| `dashboard` | Abre o resumo local |
| `pular` | Avança sem alterar a resposta |
| `cancelar` | Cancela a resposta em edição |
| `concluir` | Finaliza a conversa atual |

Entradas não reconhecidas devem ser tratadas como resposta textual, nunca como comando destrutivo.

## Dashboard local - Direto na conversa do whatsapp ou propondo redirecionar para o aplicativo.

O dashboard deve ser uma nova área da interface, sem alterar as quatro abas existentes na primeira implementação.

### Blocos recomendados

#### Resumo da conversa

- Conversas ativas.
- Conversas concluídas.
- Respostas salvas.
- Última atualização.

#### Progresso por coleção

Exemplo:

| Coleção | Respondidas | Pendentes |
|---|---:|---:|
| Anotações | 3 | 1 |
| Sessões | 6 | 4 |
| Planos | 2 | 0 |

#### Atividade recente

Lista das últimas respostas com:

- coleção;
- registro;
- pergunta;
- resposta resumida;
- data;
- ação de editar.

#### Cartão de resposta

Cada resposta deve permitir:

- editar;
- excluir somente a resposta conversacional;
- abrir o registro relacionado;
- voltar para a conversa.

A exclusão da resposta não deve excluir o registro original do Nexo.

## Componentes sugeridos

```text
src/
  components/
    AssistantChat.jsx
    AssistantQuestionCard.jsx
    AssistantCollectionPicker.jsx
    AssistantRecordPicker.jsx
    AssistantMessageList.jsx
    AssistantDashboard.jsx
    AssistantAnswerCard.jsx
  lib/
    assistantCatalog.js
    assistantConversation.js
    assistantCommands.js
  pages/
    Assistant.jsx
  styles/
    assistant.css
```

### Responsabilidades

- `assistantCatalog.js`
  - carrega e normaliza o JSON;
  - valida coleções;
  - associa registros locais ao catálogo;
  - exclui chaves relacionadas ao timer.

- `assistantConversation.js`
  - cria conversas;
  - avança perguntas;
  - confirma respostas;
  - persiste e recupera histórico;
  - não deve conter lógica de timer.

- `assistantCommands.js`
  - reconhece comandos determinísticos;
  - retorna ações tipadas;
  - não executa funções fora do escopo conversacional.

- `AssistantChat.jsx`
  - renderiza mensagens;
  - exibe cartões;
  - controla entrada e confirmação.

- `AssistantDashboard.jsx`
  - deriva métricas das respostas locais;
  - não modifica os registros de domínio.

## Guardrails obrigatórios

1. Não importar `useNexo` para iniciar, pausar, resetar ou controlar timer.
2. Não expor comandos `start`, `pause`, `break`, `resume` ou equivalentes.
3. Não escrever diretamente em `nexo_focus-timer` ou `nexo_focus-cycle`.
4. Não apagar registros originais ao excluir uma resposta.
5. Não aceitar HTML, scripts ou conteúdo executável nas respostas.
6. Tratar a resposta como texto e limitar seu tamanho.
7. Não enviar dados para rede no modo de desenvolvimento.
8. Mostrar quando um registro for apenas demonstração.
9. Manter os IDs originais para permitir futura sincronização.
10. Não armazenar tokens, credenciais ou dados sensíveis no JSON ou no histórico.

## Critérios de aceitação

- O usuário consegue iniciar uma conversa local.
- O usuário consegue escolher uma coleção e um registro.
- O cartão exibe a pergunta correta do JSON.
- A resposta é confirmada antes de ser salva.
- A resposta permanece após recarregar a página.
- O dashboard exibe contagens coerentes com as respostas salvas.
- Editar uma resposta não modifica o registro original.
- O fluxo não inicia nem altera o timer.
- O fluxo funciona quando não existem registros reais.
- A conversa pode ser encerrada e retomada.
- Nenhuma chamada HTTP é feita no modo de desenvolvimento.

## Evolução futura

### Fase 2 — integração com o app

- Adicionar a página do assistente ao roteamento atual.
- Reutilizar `useStored` para as chaves do assistente.
- Criar testes para catálogo, comandos, persistência e dashboard.
- Adicionar navegação entre o cartão e o registro original.

### Fase 3 — backend remoto

- Mapear respostas locais para `nexo_questionnaire_responses`.
- Exigir autenticação antes de sincronizar.
- Usar Supabase Edge Functions ou outro backend para webhooks.
- Implementar idempotência por `message_id`.
- Manter RLS por usuário.
- Nunca expor tokens da API do WhatsApp no frontend.

### Fase 4 — WhatsApp real

- Adaptar o transporte local para Meta WhatsApp Cloud API ou Twilio.
- Converter cartões em mensagens compatíveis com o provedor.
- Validar webhook e assinatura.
- Aplicar limites, logs e tratamento de reenvio.
- Preservar o mesmo motor de conversa usado no modo local.

## Decisão arquitetural

O motor conversacional deve ser independente do transporte:

```text
Catálogo JSON
      ↓
Motor de conversa local
      ↓
Respostas e estado
      ↓
Dashboard React

Futuro:
Motor de conversa
      ↓
Adaptador WhatsApp
      ↓
Webhook / Edge Function
      ↓
Supabase
```

Assim, o protótipo pode ser validado sem credenciais, sem custos e sem dependência de serviços externos. A integração futura troca apenas o adaptador de transporte e a persistência, preservando as perguntas, respostas, cartões e regras de segurança.

Em uma futura atualização pretende-se realizar a pergunta sobre um dia em especifico ou sobre uma semana ou um mês e a api do whatsapp criar um resumo sobre o periodo solicitado - sugerindo o que foi informado no aplicativo.