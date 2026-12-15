# OPS-01 — Governança de deployment

Base e3b73d3e985bee1112cca207fd13e2618199d7fe; PR #40 integrado, nenhum PR aberto. package.json: Vite, npm run build. Não há vercel.json na raiz; árvore completa mostra apenas workflows de qualidade e segurança. Painel privado Vercel não acessado; limite e SHA publicado desconhecidos.

## Recuperação
1. No painel Vercel, confirmar projeto, repositório bielaugustos/nex, branch de produção main, Root Directory, preset Vite, build npm run build, output dist e Node compatível com lockfile (22.x >=22.12). Registrar erro exato e SHA do último deployment Ready de produção. Não registrar segredos.
2. Conferir Usage e logs. Se quota atingida, aguardar janela indicada; não repetir deploys, excluir produção ou contratar plano sem aprovação.
3. Após autorização explícita, criar deployment do SHA aprovado, verificar Ready, domínio de produção, abertura Safari/PWA e atualização sem limpar dados. Se falhar, manter último deployment funcional e registrar diagnóstico.

## Política proposta
Main continua integração; release é publicação autorizada de SHA com CI verde. Preferir desativação de deployments automáticos por branch ou integração Git, após confirmar procedimento de publicação manual no painel. Não ativar configuração que possa impedir recuperação sem validar alternativa. Ignored Build Step não resolve quota de deployments: cancelados contam (https://vercel.com/docs/project-configuration/project-settings). Não usar diff HEAD^ como prova de que produção está atualizada. Agrupar commits e evitar PRs exclusivamente documentais repetitivos; CI continua em PRs. Nenhum token, webhook, workflow de deploy ou alteração de painel nesta etapa.

## Aceite
- [x] Main e estrutura de configuração inspecionadas.
- [ ] Identificar erro e quota reais.
- [ ] Comparar SHA publicado com main.
- [ ] Aprovar e configurar política de triggers; validar caminho manual e rollback.
- [ ] Publicar SHA autorizado e testar domínio, PWA e dados sintéticos.

Referências: https://vercel.com/docs/builds ; https://vercel.com/docs/deployments/troubleshoot-a-build ; https://vercel.com/docs/project-configuration/project-settings . Rollback: restaurar configurações anteriores registradas e último deployment Ready, somente com autorização. Não alterar storage, domínio, env ou credenciais. OPS-01 in-progress; gates KI preservados.
