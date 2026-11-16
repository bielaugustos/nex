# Nexo · PWA local-first

## O que funciona

- Navegação entre Foco, Regras, Notas, Vagas e Links
- Temporizador com início, pausa, ciclos e registro local no Diário
- Seleção de modos, metas, rotinas e planejamento de atividades
- Criação, edição e ativação de regras simuladas locais
- Notas, calendário, links, flashcards e ferramentas de carreira locais
- Listagem, busca, filtros, favoritos e acompanhamento de vagas
- Backup/importação JSON com whitelist e validação
- PWA, share target e notificações locais com camadas opcionais de Web Push
- Assistente offline determinístico para criar focos planejados, notas e regras após prévia e confirmação

## Limites importantes

- As regras não controlam o sistema operacional, Spotify ou dispositivos. São configurações simuladas.
- O modo convidado/local funciona sem Supabase ou serviço Push.
- Conta, sincronização, feed comunitário, moderação e Web Push dependem de infraestrutura opcional e configuração externa.
- As vagas locais podem ser gerenciadas e publicadas quando a infraestrutura estiver disponível, mas o Nexo não envia currículos nem confirma candidaturas externas.
- O assistente offline não usa LLM, rede ou código arbitrário; Vagas e Prompt Design permanecem fora do escopo.
- O assistente cria um item planejado em `plan-items`; não inicia o temporizador automaticamente.
- Indicadores e dados iniciais podem ser exemplos até serem substituídos por dados do usuário.

## Assistente offline

O fluxo executável está em `src/lib/offlineAssistant.js` e segue:

1. interpretar o comando localmente;
2. extrair entidades e informar campos ausentes;
3. mostrar uma prévia;
4. exigir confirmação explícita;
5. executar por adapters que usam os validadores e setters existentes;
6. impedir repetição da mesma operação confirmada.

Comandos iniciais: criação de foco planejado, nota com texto literal e regra de confirmação ao iniciar foco. A integração visual do painel e os fluxos de edição/adiamento/consulta continuam sendo etapas posteriores.

## Verificações

```bash
npx vitest run src/components/focusHome.test.js src/lib/focusHome.test.js src/lib/offlineAssistant.test.js
```

Licença: uso inicial pessoal; nenhuma licença pública definida.
