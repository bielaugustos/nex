# Auditoria inicial — 2026-12-05

Escopo: leitura remota seletiva da main, não clone completo nem execução do aplicativo. A versão declarada é 0.2.0-beta.1.

## Evidências observadas
| Evidência | Observação | Estado |
|---|---|---|
| package.json + package-lock.json | React 18, Vite 6, Vitest 5, Supabase JS/SSR, PWA; lockfile v3 | Confirmado por leitura |
| lockfile | Vitest exige ^22.12.0, ^24.0.0 ou >=26; Supabase >=22; happy-dom >=20 | Node 22.12+ da série 22 escolhido, instalação pendente |
| vite.config.js | VitePWA, registro prompt, service worker de push e manifest; Vitest happy-dom inclui src/**/*.test.js | Configuração confirmada, comportamento pendente |
| src/App.jsx | Foco, Regras, Notas, Vagas; imports lazy adicionais, ArcNav e assistente | Presença no código, UX não validada |
| src/store/NexoContext.jsx | useStored, foco, regras, diário, perfil e clientes de push | Presença no código, persistência e isolamento pendentes |
| src/lib/backup.js | Backup v1, chaves nexo_, tasks e books-library, validação e limite de 5 MB | Contrato observado, restore e migrações pendentes |
| public/nexo-push-worker.js | Categorias permitidas, texto limitado, processamento de notificações | Leitura parcial, não auditoria de segurança completa |
| scripts/checks/verify-beta.mjs | Verifica versão, arquivos, rotas, backup, PWA, mínimo de 30 arquivos de testes; --full executa Vitest e build | Comando lido; resultado não executado |
| scripts/checks/verify-27-7.mjs | Verifica sintaxe JS e imports relativos | Não equivale a validação TypeScript/JSX, browser ou segurança |
| README.md | Descreve MVP sem backend/login; dependências e código indicam expansão | Documentação possivelmente desatualizada |

## Riscos e próximos exames
- P0: testar backup/restore com dados sintéticos, isolamento de perfis, importação inválida, duplicação e recuperação. Não importar dados reais.
- P0: revisar fronteiras de autenticação, RLS, variáveis públicas VITE_, endpoints e permissões; não afirmar segurança por presença de dependências.
- P1: estabelecer baseline real de CI; classificar falhas existentes sem enfraquecer gates.
- P1: validar PWA instalada, recarga offline, atualização de SW, timer e comportamento Safari/iOS; notificações dependem de plataforma e conectividade.
- P1: confrontar README com implementação e separar recursos locais, simulados e serviços remotos.
- P2: medir bundle, tempo de abertura, acessibilidade e regressão visual com dados sintéticos.

## Limites
Nenhum teste de aplicação, deploy, auditoria de dependências, inspeção completa de servidor, avaliação de RLS ou revisão de credenciais foi realizado nesta leitura. A existência de código não comprova funcionamento. Não inferir quantidade real de testes a partir do limite de 30 do script.
