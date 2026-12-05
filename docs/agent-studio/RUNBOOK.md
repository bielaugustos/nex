# Operação do Autonomous Studio

## Preparação pelo proprietário
1. Revisar o PR de infraestrutura e seus checks. Não fazer merge se houver falhas não explicadas.
2. No Codex (https://chatgpt.com/codex), autorizar GitHub e selecionar exclusivamente bielaugustos/nex. Criar ambiente de nuvem com Node 22.x >=22.12, instalação npm ci e acesso de rede apenas quando necessário. Os controles exatos dependem da interface disponível.
3. Não inserir tokens, chaves de produção, backups pessoais ou credenciais no prompt. Se uma tarefa requer segredo, bloquear e solicitar configuração apropriada. Não ampliar permissões automaticamente.
4. Depois de aprovar a infraestrutura, solicitar uma tarefa por vez ou configurar uma execução recorrente suportada pelo ambiente Codex. Não existe agendamento de agente ativo neste PR.

## Prompt operacional reutilizável
> Leia AGENTS.md e docs/agent-studio. Inspecione main, PRs abertos e tarefas existentes. Escolha o primeiro item elegível do ROADMAP (priorize P0), sem duplicar trabalho nem alterar main. Crie branch própria; implemente a menor alteração segura, acrescente regressão, execute os gates, atualize memória e abra PR com evidências. Se houver bloqueio, registre-o sem contornar permissões. Nunca faça merge ou deploy. Informe em português o resultado e as decisões que exigem aprovação.

## Ciclo de execução
- Planejar: identificar item, base atual, critérios e PRs concorrentes; se já existir PR para o item, não criar outro.
- Implementar: uma mudança pequena, escopo explícito, dados sintéticos, sem alteração de segredo ou produção.
- Verificar: npm ci; node scripts/checks/verify-agent-infra.mjs; npm run verify:beta -- --full. Para UI, complementar com navegação, teclado/toque, modo offline e Safari/iOS. Não marcar como aprovado sem evidência.
- Entregar: abrir PR, sem merge automático; incluir rollback (reverter PR após aprovação), resultado de checks, limitações e próximos passos.
- Revisar: proprietário confere comportamento e aprova ou solicita correções. Só marcar verified com evidência.

## Leitura dos checks
A CI proposta separa pré-auditoria beta/checagem estática, Vitest e build, após instalação. Isso preserva os gates e evita perder o diagnóstico de build quando Vitest falha. Leia o resumo do job e QUALITY_BASELINE.md; nunca trate falha conhecida como autorização para ignorá-la. O comando local completo continua sendo npm run verify:beta -- --full.
Antes de selecionar uma tarefa, confira PRs concorrentes. A Security Sprint 01 permanece no PR #4 e exige resolução específica de dependências; não abra outro PR para o mesmo escopo.

## Automação e segurança
A CI executa apenas checks em pull_request para main; sem deploy e sem chave de IA. Não use pull_request_target para executar código de PR. Um futuro executor recorrente deve evitar concorrência, limitar tempo/custo, usar menor privilégio, registrar logs e parar ao detectar falhas persistentes ou PR em aberto. Nunca permitir merge ou publicação autônoma por padrão.
A proteção de branches e os gatilhos externos (ex.: Vercel) são configurações administrativas: devem ser conferidos pelo proprietário; este PR não altera essas configurações.
