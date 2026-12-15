# Registro de decisões

## D001 — Fonte oficial
Status: aceito pelo proprietário em 2026-12-05. Repositório bielaugustos/nex; main é integração. Trabalhar em branch separada e PR. Não publicar em produção nem alterar main sem autorização.

## D002 — Qualidade e privacidade
Status: proposta para revisão. Offline-first, armazenamento e backups compatíveis; serviços remotos opcionais quando viável. Não usar dados reais nos testes. Mudanças de contrato, custos, permissões, autenticação, dependências sensíveis e segurança exigem revisão explícita.

## D003 — Baseline de CI
Status: proposta. Node 22.x >=22.12 e npm ci (lockfile). Usar verificação beta completa já existente e novo teste da documentação. CI em PR, token somente leitura, sem segredos, timeout, cancelamento de execuções obsoletas. Não adicionar deploy. A série 22 é compatível com engines observados; confirmar na execução.

## D004 — Autonomia limitada
Status: proposta. Agentes podem analisar, propor, implementar e abrir PR em branches próprias. Merge, deploy, permissões, segredos, gastos e migrações destrutivas exigem aprovação. Não provisionar agente recorrente nem credenciais neste PR. Automação futura deve ter limites, logs, idempotência e mecanismo de pausa.

## D005 — Memória técnica
Status: proposta. AGENTS.md e docs/agent-studio registram políticas, evidências e decisões; código/testes prevalecem. Atualizações são revisadas no mesmo PR da mudança. Não armazenar informação pessoal desnecessária.


## D006 — Knowledge Intelligence: fonte e derivados separados
Status: proposta para revisão documental, trilha solicitada pelo proprietário em 2026-12-14. A nota em sessions.note permanece fonte de verdade; análises são registros derivados, versionados, rastreáveis, revisáveis e excluíveis. Não sobrescrever originais, não inferir vínculos ambíguos, não reter versões textuais ocultamente. Processamento local primeiro; modelos externos opcionais exigem consentimento explícito por operação e revisão de segurança. Nenhuma mudança de schema, backup, dependências ou permissões autorizada por esta decisão documental. Critérios e gates em ROADMAP.md.

## D007 — Separação integração/publicação
Proposta: main integra código; release publica SHA aprovado explicitamente. Não alterar triggers, custos ou credenciais sem validar recuperação e aprovação. Ver OPS-01.
