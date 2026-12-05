# Registro de decisões

## D001 — Fonte oficial
Status: aceito pelo proprietário em 2026-12-05. Repositório bielaugustos/nex; main é integração. Trabalhar em branch separada e PR. Não publicar em produção nem alterar main sem autorização.

## D002 — Qualidade e privacidade
Status: proposta para revisão. Offline-first, armazenamento e backups compatíveis; serviços remotos opcionais quando viável. Não usar dados reais nos testes. Mudanças de contrato, custos, permissões, autenticação, dependências sensíveis e segurança exigem revisão explícita.

## D003 — Baseline de CI
Status: proposta. Node 22.x >=22.12 e npm ci (lockfile). Usar verificação beta completa já existente e novo teste da documentação. CI em PR, token somente leitura, timeout, cancelamento de execuções obsoletas. O deploy de produção ocorre apenas após push ou execução manual na main, usando secrets da Vercel. A série 22 é compatível com engines observados; confirmar na execução.

## D004 — Autonomia limitada
Status: proposta. Agentes podem analisar, propor, implementar e abrir PR em branches próprias. Merge, deploy, permissões, segredos, gastos e migrações destrutivas exigem aprovação. Não provisionar agente recorrente nem credenciais neste PR. Automação futura deve ter limites, logs, idempotência e mecanismo de pausa.

## D005 — Memória técnica
Status: proposta. AGENTS.md e docs/agent-studio registram políticas, evidências e decisões; código/testes prevalecem. Atualizações são revisadas no mesmo PR da mudança. Não armazenar informação pessoal desnecessária.
