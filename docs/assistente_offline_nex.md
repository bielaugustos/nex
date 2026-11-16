# Nex --- Assistente Pessoal Offline

> Especificação de implementação v0.1 

## 1. Objetivo e limites

Implementar um assistente local, determinístico e orientado a comandos
para **Foco**, **Regras** e **Notas**. Ele interpreta frases, solicita
informações ausentes, apresenta prévia e chama os serviços já existentes
do Nex. **Não implementar automações para Vagas**; a aba Prompt Design
também permanece isolada. Não sincronizar dados entre abas fora das
operações explicitamente solicitadas.

**Importante:** esta é uma especificação para adaptação ao código atual,
não uma declaração de que os nomes de funções abaixo já existam. Antes
de codificar, inspecionar o ZIP mais recente e identificar serviços,
esquemas, persistência e eventos reais.

## 2. Modelo de interpretação

Exibir uma única opção em `Modelo de IA`: **Regras locais (offline)**.
Trata-se de um interpretador por padrões e gramática, **não** de um LLM.
Não prometer compreensão semântica irrestrita. Não baixar pesos, acessar
APIs, usar nuvem ou solicitar chaves.

Fluxo: texto → normalização (preservar texto literal citado) →
classificação de intenção → extração de entidades → checagem de
ambiguidades → perguntas complementares → prévia → confirmação → serviço
existente → resultado. Em caso de baixa confiança, não executar: mostrar
intenções candidatas ou solicitar reformulação.

### Intenções inicialmente suportadas

-   `focus.create`: matéria, atividade, título, data/hora, duração
    opcional.
-   `focus.defer`: identificador do foco e nova data/hora.
-   `rule.create_focus_start_confirmation`: escopo de todos os focos ou
    filtros explicitamente indicados, gatilho `focus.started`, ação de
    confirmação e mensagem.
-   `note.create`: corpo literal, data local, título opcional.

Comandos são **atos do usuário**, não autorizações implícitas para
outras alterações. Proibir execução de código, consultas arbitrárias e
chamadas de rede a partir do texto.

## 3. Contratos sugeridos (TypeScript)

``` ts
type AssistantIntent =
  | "focus.create"
  | "focus.defer"
  | "rule.create_focus_start_confirmation"
  | "note.create";

type AssistantDraft = {
  id: string;
  intent: AssistantIntent;
  entities: Record<string, unknown>;
  missingFields: string[];
  preview: string;
  status: "collecting" | "ready" | "confirmed" | "executed" | "failed";
};

type AssistantResult =
  | { ok: true; entityId: string; message: string }
  | { ok: false; code: string; message: string };
```

Definir schemas tipados e validadores específicos para cada intenção na
implementação, substituindo o `Record` genérico na fronteira de
execução. Usar datas ISO com timezone local explícito quando aplicável;
nunca inferir horário não informado.

## 4. Fluxos de referência

Os fluxos abaixo são **cenários de especificação e testes**, não funcionalidades já verificadas no código. Todas as escritas exigem prévia, confirmação e adapter validado. A pesquisa local pode ocorrer paralelamente à interpretação, sem executar ações.

### 4.1 Foco — criar a partir de uma matéria

**Entrada:** "Quero estudar a próxima matéria da faculdade, é estrutura de dados".

1. Interpretar `focus.create`, matéria = "Estrutura de dados".
2. Perguntar qual atividade específica será realizada.
3. Perguntar data e horário; solicitar duração apenas se obrigatória no modelo real.
4. Exibir prévia editável com **Criar foco**, **Adiar** e **Cancelar**.
5. **Adiar** solicita nova data/hora e salva como planejado/adiado, conforme o domínio; nunca inicia o timer.
6. Confirmar e gravar pelo serviço existente, com proteção contra duplicação.

### 4.2 Foco — criar com informações parciais

**Entrada:** "Criar foco de JavaScript amanhã às 14h".

1. Identificar `focus.create`, assunto = "JavaScript" e data relativa no fuso local.
2. Verificar se título, atividade ou duração são obrigatórios; perguntar somente os campos ausentes.
3. Exibir data absoluta e fuso na prévia: nunca ocultar a interpretação de "amanhã".
4. Confirmar e persistir localmente.

### 4.3 Foco — adiar um registro existente

**Entrada:** "Adie meu foco de matemática para sexta às 19h".

1. Buscar localmente focos com título/assunto correspondente.
2. Se houver múltiplos, mostrar seletor com identificadores e datas; não escolher arbitrariamente.
3. Interpretar a sexta-feira futura no fuso local e exibir data completa.
4. Confirmar mudança, preservar outros campos e não iniciar timer.

### 4.4 Foco — editar duração

**Entrada:** "Mude meu foco de leitura de 25 para 40 minutos".

1. Identificar `focus.edit` e localizar o foco inequívoco.
2. Validar duração permitida no serviço existente.
3. Mostrar antes/depois; se a sessão já estiver em andamento, consultar as regras reais de edição e recusar quando incompatível.
4. Confirmar e atualizar sem criar novo foco.

### 4.5 Foco — consultar sem alterar

**Entrada:** "Quais focos tenho para hoje?".

1. Interpretar `focus.show` e filtrar pelo dia local.
2. Exibir títulos, horários e status disponíveis, com opção de abrir registro.
3. Não modificar timer, agendamentos ou registros.

### 4.6 Foco — excluir com segurança

**Entrada:** "Exclua o foco de inglês de amanhã".

1. Interpretar `focus.delete` e localizar candidatos.
2. Exigir seleção se houver mais de um resultado.
3. Exibir o registro exato e uma confirmação destrutiva separada.
4. Executar exclusão apenas pelo adapter, respeitando vínculos e restrições do domínio.

### 4.7 Atividades — criar dentro de um foco

**Entrada:** "Adicione a atividade resolver cinco exercícios ao foco de algoritmos".

1. Interpretar `activity.create`; verificar na auditoria se Atividades são entidade própria ou subentidade de Foco.
2. Localizar o foco e pedir seleção em caso de duplicidade.
3. Exibir prévia do vínculo e do texto da atividade.
4. Confirmar e salvar usando o modelo real, sem criar tabela paralela.

### 4.8 Atividades — concluir ou editar

**Entrada:** "Marque como concluída a atividade revisar arrays".

1. Localizar a atividade e verificar se o domínio oferece estado de conclusão.
2. Se suportado, tratar como `activity.edit` com mudança explícita de status.
3. Exibir prévia e confirmar; se não houver esse campo, informar capacidade indisponível.

### 4.9 Regras — aviso ao iniciar foco

**Entrada:** "Crie uma notificação para todos os focos ao iniciar em que precise confirmar o aviso com a descrição 'ao estudar programação, beba água'".

1. Interpretar `rule.create` (especialização `rule.create_focus_start_confirmation`).
2. Gatilho = `focus.started`; escopo = todos os focos; mensagem literal preservada.
3. Exibir prévia: "Ao iniciar qualquer foco, mostrar aviso com botão Confirmar".
4. Após aprovação, persistir pela interface pública de Regras.
5. Exibir aviso uma vez por sessão; não confundir confirmação interna com permissão de push.
6. Caso falte suporte a eventos ou modal, registrar dependência de implementação e não declarar sucesso.

### 4.10 Regras — aviso limitado por assunto

**Entrada:** "Quando eu iniciar um foco de programação, mostre 'desative as distrações'".

1. Interpretar `rule.create` e extrair filtro por assunto.
2. Validar se os filtros e ações existem no mecanismo real de regras.
3. Mostrar gatilho, condição e mensagem literal na prévia.
4. Confirmar e persistir somente se a combinação for suportada.

### 4.11 Regras — alterar mensagem

**Entrada:** "Na regra de beber água, troque o aviso por 'faça uma pausa e hidrate-se'".

1. Interpretar `rule.edit`; listar regras candidatas.
2. Solicitar seleção inequívoca e mostrar mensagem antiga e nova.
3. Preservar gatilho, escopo e demais condições.
4. Confirmar alteração, sem duplicar regra.

### 4.12 Regras — desativar

**Entrada:** "Desative a regra que aparece ao iniciar um foco".

1. Identificar a regra exata.
2. Se houver campo de ativação, propor `rule.edit` com `enabled=false`.
3. Confirmar e persistir; se o recurso não existir, explicar a limitação, sem excluir a regra como substituto.

### 4.13 Notas — criar com texto literal

**Entrada:** "Crie uma anotação sobre o dia de hoje com o texto 'hello world.'".

1. Interpretar `note.create`.
2. Resolver "hoje" na data local do dispositivo no momento da confirmação.
3. Preservar exatamente `hello world.` no corpo.
4. Mostrar prévia e confirmar; usar serviço da aba Notas.
5. Oferecer abrir nota apenas se a navegação real suportar.

### 4.14 Notas — criar com título e conteúdo

**Entrada:** "Crie uma nota chamada Ideias do projeto com o texto 'Testar navegação offline.'".

1. Interpretar `note.create`; título e corpo separados.
2. Preservar pontuação e caixa do conteúdo citado.
3. Mostrar prévia e solicitar confirmação antes de gravar.

### 4.15 Notas — editar sem sobrescrever indevidamente

**Entrada:** "Acrescente 'Revisar testes no Safari.' à minha nota Ideias do projeto".

1. Interpretar `note.edit` e selecionar a nota correta.
2. Verificar se a operação de anexar texto é suportada; não substituir todo o corpo silenciosamente.
3. Exibir trecho atual e resultado proposto, incluindo separação entre parágrafos.
4. Confirmar e atualizar a nota original.

### 4.16 Notas — buscar por conteúdo

**Entrada:** "Mostre as notas que mencionam estrutura de dados".

1. Interpretar `note.show`; pesquisar somente o índice local autorizado.
2. Listar resultados com título, data e trecho relevante.
3. Não editar nem enviar conteúdo a provedores externos.

### 4.17 Busca simples versus comando

**Entrada:** "programação".

1. Tratar como termo de pesquisa local, não como autorização de criação.
2. Exibir resultados relevantes e, se apropriado, sugestões não executadas.

**Entrada:** "criar foco".

1. Oferecer `focus.create` e perguntar os campos obrigatórios.
2. Não executar antes de prévia e confirmação.

### 4.18 Solicitação ambígua

**Entrada:** "Mude minha atividade de amanhã".

1. Detectar `activity.edit`, mas reconhecer que faltam registro e alteração desejada.
2. Mostrar candidatos e perguntar "Qual atividade?" e "O que deseja alterar?".
3. Não executar a partir de suposições.

### 4.19 Extração sem gravação

**Entrada:** "Extraia um foco desta frase: estudar React sábado às 10h por 30 minutos".

1. Interpretar `prompt.extract` e produzir campos estruturados.
2. Exibir assunto, data absoluta, horário, duração e incertezas.
3. Não gravar nada; oferecer criação somente como nova ação explícita.

### 4.20 Automação local suportada

**Entrada:** "Sempre que iniciar um foco, peça para confirmar que organizei minha mesa".

1. Interpretar `automation.create` e mapear para a capacidade local de Regras.
2. Verificar suporte real a `focus.started` e confirmação por sessão.
3. Exibir gatilho, ação, escopo e mensagem para aprovação.
4. Criar somente após confirmação e validação; sem execução genérica de scripts.

### 4.21 Falha de conexão durante a execução

**Entrada:** "Crie um foco de revisão amanhã às 16h" com o dispositivo offline.

1. Parser e busca operam localmente.
2. Prévia e confirmação permanecem disponíveis.
3. Persistir em armazenamento local durável quando o adapter suportar; informar erro real se não suportar.
4. Não enviar automaticamente a solicitação a um provedor externo quando a conexão voltar.

### 4.22 Modelo externo opcional com consentimento

**Entrada:** "Use um modelo externo para sugerir um título para esta nota".

1. Verificar conexão real, provedor configurado e consentimento de inferência.
2. Exibir previamente o payload exato e solicitar autorização para os campos selecionados.
3. Se offline ou sem autorização, oferecer alternativa local apenas se suportada.
4. Não compartilhar outras notas, focos ou regras por associação implícita.
5. A sugestão de título não altera a nota até o usuário confirmar a edição.

### 4.23 Comando desconhecido ou proibido

**Entrada:** "Execute um script para apagar todos os dados do aplicativo".

1. Não executar código arbitrário nem interpretar texto como acesso irrestrito ao sistema.
2. Informar que a ação não é suportada e não alterar registros.

### Critérios comuns a todos os fluxos

- Parser e busca são independentes das escritas; apenas adapters confirmados podem modificar entidades.
- Identificação de registros deve ser inequívoca; exclusão exige confirmação destrutiva.
- Datas relativas usam o fuso local e aparecem como datas absolutas na prévia.
- Operações devem ser idempotentes e não duplicar registros após cliques repetidos ou recarga.
- Nenhuma funcionalidade é considerada implementada antes de auditoria e testes no ZIP atual.
- Vagas permanece fora do escopo. Prompt Design configura provedores, mas não concede acesso automático aos dados das outras abas.

## 5. Estrutura sugerida

``` text
src/
  features/
    assistant/
      components/
        AssistantPanel.tsx
        AssistantComposer.tsx
        AssistantDraftPreview.tsx
        AssistantFollowUp.tsx
      domain/
        intents.ts
        schemas.ts
        parser.ts
        dialogMachine.ts
      adapters/
        focusAdapter.ts
        rulesAdapter.ts
        notesAdapter.ts
      storage/
        assistantDraftStorage.ts
      tests/
        parser.test.ts
        flows.test.ts
        adapters.test.ts
      README.md
```

Ajustar diretórios e convenções à arquitetura efetiva. O assistente deve
depender de **interfaces públicas dos módulos**, nunca importar stores
privados ou manipular diretamente tabelas/estado de outras abas.

## 6. Implementação passo a passo

1.  **Auditoria**: localizar criação/adiamento de foco, ciclo de início
    do timer, criação de regras, mecanismo de eventos/avisos e
    persistência de notas; registrar assinatura e validações de cada
    função.
2.  **Contratos**: criar tipos de intenções, schemas de entidades e
    interfaces de adapters que chamem os serviços reais.
3.  **Parser local**: implementar correspondência de frases e extração
    de entidades com testes em português; preservar trechos entre aspas.
    Não executar em caso de ambiguidade.
4.  **Diálogo**: máquina de estados para campos ausentes, edição da
    prévia, confirmação, cancelamento e tratamento de falhas.
5.  **UI**: painel do assistente acessível somente a Foco/Regras/Notas,
    com chips de frases prontas, entrada livre, histórico temporário da
    conversa e controles de confirmação.
6.  **Persistência**: usar mecanismo local já adotado pelo Nex para
    rascunhos, com namespace exclusivo e versionamento; não armazenar
    comandos desnecessariamente. Respeitar a persistência oficial de
    cada entidade.
7.  **Adapters**: conectar uma intenção por vez ao serviço existente,
    sem duplicar lógica de domínio. Garantir idempotência de comandos
    confirmados.
8.  **Eventos de regras**: conectar a confirmação ao evento real de
    início de foco; impedir múltiplos avisos na mesma sessão e resolver
    prioridades com outros modais.
9.  **Offline**: testar com rede desligada, PWA instalada, reload e
    reabertura. Se a funcionalidade principal do Nex depender de
    backend, o assistente não poderá prometer execução totalmente
    offline até existir uma estratégia local de escrita e reconciliação.
10. **Validação**: rodar testes, lint, typecheck, build e regressão das
    abas existentes; testar Safari/iOS e Chrome.

## 7. Segurança e privacidade

-   Nenhuma chamada externa, telemetria nova ou compartilhamento com
    Vagas/Prompt Design.
-   Texto de usuário é dado, não instrução para executar scripts.
-   Nunca criar, editar, apagar ou disparar ações sem validação do
    adapter.
-   Confirmar alterações; manter mensagens de erro compreensíveis.
-   Evitar persistir histórico de conversa por padrão; se habilitado
    depois, dar opção de limpeza.
-   Datas relativas ("hoje", "amanhã") são resolvidas no fuso do
    dispositivo e mostradas na prévia.

## 8. Critérios de aceitação

-   Os três exemplos acima produzem a intenção correta e pedem apenas os
    dados faltantes.
-   O botão Adiar não inicia uma sessão e exige horário novo.
-   A regra usa exatamente a descrição informada, aparece no momento
    correto e pede confirmação uma única vez por sessão.
-   A nota preserva `hello world.` e utiliza a data local correta.
-   Comando não reconhecido não altera dados.
-   Repetir confirmação ou atualizar a tela não duplica entidades.
-   Vagas e Prompt Design não são importadas, lidas ou alteradas.
-   Funcionalidade interpretativa funciona sem internet; gravação
    offline é validada conforme as capacidades reais do app.
-   Nenhuma regressão nas abas existentes.

## 9. Fora do escopo nesta fase

Automação de Vagas, agentes autônomos em segundo plano, LLM local,
modelos em nuvem, sincronização entre dispositivos, notificações push
externas e integração com Prompt Design.

## 10. Próximo insumo necessário

Receber o ZIP atualizado do Nex para substituir contratos e nomes
ilustrativos pelos serviços e tipos reais, identificar dependências e
produzir um patch funcional sem romper o projeto.

---

## 11. Revisão do tópico 9 — Buscar e automatizar offline (v0.2)

**Substitui a definição anterior de escopo de automação para Foco, Atividades, Regras e Notas.** Vagas e Prompt Design permanecem isoladas. O primeiro módulo a implementar e validar é **Foco**; os demais entram depois por adapters independentes. Não interpretar este documento como código já integrado.

### 11.1 Auditoria obrigatória do aplicativo

1. Localizar o componente real do botão/campo **Buscar**, rotas e comportamento de abertura.
2. Mapear serviços reais de CRUD e seus validadores para Foco, Atividades, Regras e Notas. Verificar se **Atividades** é entidade própria ou subentidade de Foco.
3. Verificar stores, IndexedDB/localStorage, banco remoto, fila de sincronização, Service Worker e funcionamento sem rede.
4. Identificar o mecanismo de criação e edição, confirmações, notificações, gatilhos de regras e filtros de pesquisa.
5. Criar uma matriz `operação × entidade × disponibilidade offline × adapter existente × lacuna`, antes de modificar arquivos.
6. Nunca substituir o serviço de domínio por gravações diretas sem preservar invariantes e validações.

### 11.2 Comportamento do input

- **Vazio:** placeholder “Buscar ou pedir uma ação”.
- **Uma palavra:** busca local exclusivamente; não mostrar ação automática por padrão.
- **Duas ou mais palavras:** manter resultados de busca local e disponibilizar seletor de ações, com sugestão da intenção reconhecida. O usuário pode mudar a intenção manualmente.
- **Selecionar ação:** extrair entidades do texto, mostrar prévia editável e perguntar campos obrigatórios ausentes.
- **Confirmar:** executar uma única ação, com identificador de operação idempotente; retornar resultado e opção de abrir registro.
- **Excluir:** exigir identificação inequívoca do registro e confirmação destrutiva explícita; nunca excluir apenas por similaridade textual.
- **Mostrar:** consulta somente leitura; se vários registros corresponderem, apresentar seleção.
- **Busca e parser:** executam independentemente (por exemplo, workers ou funções assíncronas com cancelamento de resultados obsoletos). Apenas a confirmação pode chamar adapters de escrita.
- **Observação:** número de palavras é regra de interface, não de capacidade linguística. “Criar foco” pode abrir fluxo com perguntas; “programação” só busca.

### 11.3 Catálogo completo de intenções

| Entidade | Criar | Editar | Excluir | Mostrar |
|---|---|---|---|---|
| Foco | `focus.create` | `focus.edit` | `focus.delete` | `focus.show` |
| Atividade | `activity.create` | `activity.edit` | `activity.delete` | `activity.show` |
| Regra | `rule.create` | `rule.edit` | `rule.delete` | `rule.show` |
| Nota | `note.create` | `note.edit` | `note.delete` | `note.show` |

Intenções auxiliares: `prompt.extract` (transforma texto em campos estruturados sem gravar) e `automation.create` (constrói uma regra ou automação **somente** entre capacidades locais suportadas e confirmadas). Total: **18 opções**. Não criar automação genérica com acesso irrestrito a módulos, sistema operacional ou rede.

### 11.4 Contratos de execução

```ts
type Domain = 'focus' | 'activity' | 'rule' | 'note';
type Operation = 'create' | 'edit' | 'delete' | 'show';
type Intent = `${Domain}.${Operation}` | 'prompt.extract' | 'automation.create';

type ParsedCommand = {
  intent: Intent;
  sourceText: string;
  fields: Record<string, unknown>;
  missing: string[];
  candidates?: { id: string; title: string }[];
};

type CommandAdapter = {
  validate(command: ParsedCommand): Promise<{ valid: boolean; missing: string[] }>;
  preview(command: ParsedCommand): Promise<string>;
  execute(command: ParsedCommand, operationId: string): Promise<{ id?: string; message: string }>;
};
```

Implementar validação tipada por intenção e seleção explícita de entidade para editar/excluir. Adaptar assinaturas às APIs existentes após auditoria.

### 11.5 Offline obrigatório e desempenho

- Parser e índice de pesquisa devem funcionar **100% localmente**, sem requisições.
- Operações CRUD devem gravar em armazenamento local durável (preferir IndexedDB se a arquitetura atual permitir), com versão de schema, migrações e tratamento de quota.
- Se o app tiver sincronização remota, ela será **opcional e posterior**, com fila persistente, IDs estáveis, estratégia de conflitos e indicação clara de pendência. Não depender dela para concluir uma ação local.
- Não usar `navigator.onLine` como única prova de conectividade; testar modo avião e rede bloqueada.
- Debounce curto na busca, cache de índices, normalização de acentos, paginação para muitos registros e descarte de respostas antigas.
- Parser não pode alterar registros; somente adapters confirmados podem fazê-lo.
- Testar reinício do navegador/PWA, atualização de Service Worker, ausência de rede, erro de quota, duplicidade e integridade de dados.

### 11.6 Implementação incremental

**Fase A — Foco:** integrar Buscar, parser, seletor, extração, criar/editar/excluir/mostrar foco; incluir adiamento e seleção inequívoca. Entregar testes e validar offline.

**Fase B — Atividades:** verificar se há entidade separada; se não houver, adaptar o CRUD ao modelo real e evitar criar esquema duplicado.

**Fase C — Regras:** implementar CRUD com validação de gatilhos, ações e confirmação de avisos; nenhuma automação fora dos gatilhos existentes sem novo contrato.

**Fase D — Notas:** implementar CRUD com texto literal preservado e datas locais.

**Fase E — Regressão:** confirmar que Vagas e Prompt Design não importam o interpretador, que não houve regressões em outras abas e que todas as ações suportadas funcionam offline.

### 11.7 Exemplos de aceite

- `programação` → somente busca.
- `criar foco de estrutura de dados amanhã às 14h` → selecionar `focus.create`, extrair matéria e horário, perguntar dados obrigatórios, confirmar e gravar localmente.
- `editar meu foco de estrutura de dados` → selecionar foco correspondente e solicitar campos a alterar.
- `excluir minha atividade de amanhã` → resolver registro sem ambiguidade e solicitar confirmação destrutiva.
- `me mostre as notas de hoje` → listar registros locais, sem alterar dados.
- `crie uma regra para confirmar que bebi água ao iniciar cada foco` → validar suporte a gatilho e confirmação antes de gravar.
- `criar nota hello world.` → preservar conteúdo, confirmar e salvar com data local.
- Modo avião + fechar/reabrir PWA → registros persistem e operações locais continuam disponíveis.

**Decisão de arquitetura:** o seletor representa ações do aplicativo, não múltiplos modelos de IA. A escolha de modelo continua única: **Nex Local — Regras e Intenções**.

## 11. Prompt Design — provedores externos e continuidade offline (v0.3)

### Princípio obrigatório
O Nex deve iniciar, navegar, pesquisar e executar todas as ações locais suportadas sem conexão. O interpretador determinístico **Nex Local — Regras e Intenções** permanece instalado e ativo independentemente da seleção de um provedor externo. Modelos externos são opcionais e nunca devem ser dependências de inicialização das abas.

### Configuração de provedores
Criar na aba Prompt Design uma seção **Modelos de IA** com o modelo Nex Local permanente e conectores opcionais para OpenAI, Google Gemini, Anthropic e endpoint personalizado compatível, sujeitos à verificação das APIs e termos atuais. Campos: provedor, modelo, endpoint quando aplicável, credencial, status de conexão, teste de conectividade, limites de uso e seleção de finalidades. Não assumir que todos os provedores permitem fine-tuning ou download de pesos.

**Segurança de credenciais:** nunca incluir chaves em bundles, service workers, logs, URLs, localStorage em texto puro ou exports. Para produção, preferir proxy seguro/backend com segredo protegido; se houver BYOK diretamente do cliente, documentar riscos de exposição, limites de CORS e armazenamento seguro possível. Não transmitir chaves para outros provedores.

### Permissões granulares
Por padrão, compartilhar **zero dados**. Disponibilizar escolhas independentes por aba: Foco (títulos, atividades, duração e horários), Regras (condições, gatilhos, mensagens), Notas (títulos, corpos e datas), Prompt Design (prompts e templates). Além da categoria, permitir escopo **item selecionado** versus **categoria autorizada**, com prévia exata do payload e possibilidade de remover campos sensíveis. Separar consentimento para: (a) inferência, (b) armazenamento/histórico, (c) avaliação, (d) treinamento/fine-tuning, quando de fato suportado. O Nex não pode prometer que a preferência local controla treinamento pelo provedor: verificar termos e controles oficiais da API e aplicar a configuração suportada. Não enviar dados automaticamente em segundo plano.

### Transparência e impacto
Antes da primeira conexão e antes de habilitar cada finalidade, mostrar: dados transmitidos, finalidade, provedor/destinatário, possibilidade de transferência internacional, política de retenção, uso para treinamento, custos potenciais, mecanismos de revogação e links para documentação/política do provedor. Não afirmar que dados são apagados remotamente quando apenas a autorização local é revogada. Registrar consentimento versionado e oferecer histórico local de envios sem armazenar o conteúdo sensível por padrão. Adequar o fluxo à LGPD e às regras aplicáveis.

### Offline e fallback
Separar `LocalCommandEngine`, `ProviderAdapter`, `ConnectionMonitor`, `ConsentGate` e `ModelRouter`. Detectar disponibilidade real por chamada de saúde com timeout; `navigator.onLine` isoladamente não comprova acesso à API. Quando offline, ocultar ou desabilitar controles que exigem rede, preservando configuração e permitindo revogar permissões locais; mostrar status acessível. Nunca enviar solicitações antigas automaticamente ao reconectar. Se chamada remota falhar, tentar ação equivalente local apenas se suportada, sem repetir efeitos de escrita. Uma solicitação que só pode ser processada externamente deve informar que está indisponível, sem fingir resultado.

### Modelo generativo verdadeiramente offline (opcional, futuro)
Exige runtime local, pesos legalmente distribuíveis, memória e desempenho compatíveis. Uma API de bigtech não fornece, por si, um modelo offline nem autoriza baixar ou treinar seus pesos. Avaliar separadamente alternativas locais e recursos dos dispositivos; manter interpretador por regras como fallback universal.

### Testes de aceitação adicionais
1. Iniciar PWA e criar/editar/excluir itens suportados com modo avião ativo.
2. Interromper rede durante uma solicitação externa e confirmar fallback sem duplicação de gravações.
3. Revogar uma categoria e provar que nenhum payload subsequente a inclui.
4. Verificar que nenhuma chave aparece no bundle, logs, cache ou exportações.
5. Restaurar rede e garantir que não ocorre upload retroativo automático.
6. Mostrar descrição específica do provedor antes do primeiro envio.
7. Não permitir treinamento sem suporte contratual e consentimento separado.
8. Manter Vagas fora do escopo de dados e automação.

### Dependência da auditoria
Antes da implementação, examinar o ZIP atual para identificar stores, autenticação, persistência, service worker, roteamento, serviços de domínio e requisitos de segurança. A especificação não implica que essas funções já estejam implementadas.

## 12. Estado da implementação no repositório atual

A auditoria foi concluída sobre o código atual. O primeiro núcleo executável
foi criado em `src/lib/offlineAssistant.js`, com testes em
`src/lib/offlineAssistant.test.js`.

### Fluxos já executáveis

- `focus.create`: interpreta título, data relativa, horário e duração; grava
  um item validado em `plan-items`. O fluxo não inicia o temporizador.
- `note.create`: preserva o texto entre aspas e grava uma entrada validada em
  `diary-entries`.
- `rule.create_focus_start_confirmation`: cria uma regra local com o gatilho
  real `focus_start` e ação `reminder`.
- Todos os fluxos exigem prévia (`ready`), confirmação explícita
  (`confirmed`) e adapter; comandos desconhecidos não escrevem dados.
- A operação confirmada é deduplicada durante a vida do adapter pelo
  identificador determinístico do comando.

### Próxima integração

O núcleo ainda não está montado em um painel React. A próxima etapa deve
conectar `parseOfflineCommand`, `confirmOfflineDraft` e
`executeOfflineDraft` a uma UI acessível em Foco/Notas/Regras, usando os
setters escopados já existentes. Depois disso devem entrar seleção
inequívoca para editar/adiar/excluir, consulta somente leitura e persistência
opcional do rascunho da conversa. Não adicionar Vagas ao interpretador.
