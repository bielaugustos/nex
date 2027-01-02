# Histórico de desenvolvimento

## 2027-01-02 — Security Sprint: fechamento da cadeia PWA e ws (continuação do PR #48)
- A versão inicial do PR #48 corrigiu minimatch e semver, mas deixou quatro registros de dependências de desenvolvimento. Retomada autorizada para fechar o gate antes de avançar funcionalidades.
- Override Workbox/glob de 14.0.6 para 15.0.14, minimatch de 11.0.25 para 11.0.26 (range exigido pelo novo glob), path-scurry de 3.0.3 para 4.1.8 por resolução npm e ws de 8.23.1 para 8.23.4 dentro do range de happy-dom. Sem alteração de Vite, vite-plugin-pwa, Workbox, dependências de runtime/servidor, código da aplicação ou workflows. O override de glob continua fora do range declarado pelo Workbox e é tratado como exceção transitória, sujeita a teste de build/PWA.
- Auditorias locais (`npm audit --package-lock-only`, `--omit=dev` e `npm --prefix server audit --package-lock-only`): 0 registros nos três escopos. Node 22.24.0 / npm 11.21.3. Segurança da aplicação não é garantida pela ausência de registros npm.
- `npm ci`, `verify-agent-infra.mjs`, `verify:beta -- --full` aprovados: estática 345 módulos, 693/693 testes em 116 arquivos, build PWA (96 entradas precache, 4433,18 KiB, manifest e SW). Aviso de chunk grande mantido; sem alterações no dist versionado.
- Teste real de navegador Chromium headless com emulação de toque mobile e build servido em localhost, sem credenciais: 25 notas sintéticas, perfil guest, modal 390×844 e drawer 375×620. Gesto vertical via CDP avançou 459 px e 171 px respectivamente; scroll do documento permaneceu em 0; última nota acessível sem recorte; minimizar/expandir preservou 25 notas. Service worker ativado, precache presente, recarga sem rede e reabertura de Hoje → Leituras → Notas confirmou as 25 notas nos dois cenários, sem erros JS. Chromium obtido como ferramenta temporária externa ao projeto; não adicionar dependência ao app. Safari/WebKit/iPhone físico, instalação e atualização real da PWA ainda pendentes.
- Aceite: conferir CI deste commit, validar Safari/PWA iOS e o funcionamento offline no dispositivo antes de liberar NX-01/NX-04/ST-05. Nenhum merge, deploy manual, acesso a dados reais ou alteração de permissões. Rollback: reverter o commit desta continuação; não aplicar downgrade automático de PWA.

## 2027-01-02 — Security Sprint: dependências de desenvolvimento (pré-NX-01)
- Escopo autorizado: mitigação pontual de `minimatch` (GHSA-p9q2-3w37-w9wr) e `semver` (GHSA-rfgr-cjwv-66j6), a partir da main `fe1b4fd`. Mantidos `vite-plugin-pwa` 2.0.0, Workbox 7.4.1 e glob 14.0.6; sem alteração de código da aplicação, configuração PWA, dados, permissões ou workflow.
- Atualização restrita: override Workbox/glob/minimatch de 11.0.10 para 11.0.25; `semver` no lockfile de 6.3.1 para 6.3.2 dentro dos ranges Babel existentes. O novo minimatch exige `@isaacs/nonrecursive-glob-match` e `brace-expansion` atualizados pelo npm (1.1.15 e 5.1.6). Nenhuma dependência de runtime ou servidor mudou.
- Auditoria local em Node 22.24.0 e npm 11.21.3: baseline atualizou de 2 registros moderados em 30/12 para 7 registros de pacotes (6 moderados, 1 alto) na consulta de 02/01. Depois da correção, 4 registros permanecem (3 moderados: glob, workbox-build, vite-plugin-pwa; 1 alto: ws), todos de desenvolvimento. Os dois alvos e o registro transitivo `@isaacs/nonrecursive-glob-match` não aparecem mais; runtime (`--omit=dev`) e servidor retornaram zero registros. Não é auditoria completa de segurança. Não aplicar downgrade automático de PWA; tratar os restantes em revisão própria, sem relaxar o gate.
- Validação local: `npm ci`, `node scripts/checks/verify-agent-infra.mjs` e `npm run verify:beta -- --full` aprovados; 345 módulos na estática, 693/693 testes em 116 arquivos, build PWA com manifest, SW e 96 entradas de precache. Apenas aviso de chunk grande no build. `git diff --check` aprovado. Os testes em navegador não foram concluídos: Chromium local sem executável e download de headless shell indisponível (403). Safari/iOS e recarga offline real continuam pendentes.
- Aceite: confirmar checks do PR, revisar os quatro registros remanescentes, testar instalação/recarga offline e atualização do service worker em ambiente sintético (incluindo Safari/PWA iOS). Não declarar NX-01/NX-03 liberados. Rollback: reverter o commit de dependências em PR separado ou fechar este PR antes do merge. Nenhum merge nem deploy manual.

## 2026-12-30 — Correção isolada: rolagem das notas de leitura no iOS (pré-NX-01)
- Captura enviada pelo proprietário mostra o painel “notas da leitura” sendo cortado/encoberto pela interface inferior em uma tela Hoje no iPhone.
- Diagnóstico de código: `Modal.jsx` bloqueia scroll da página; `focusHome.css` usa `overflow:hidden` no drawer e rolagem em filhos; `BookLibrarySheet.module.css` antes não limitava a altura do histórico nem criava um contêiner rolável específico.
- Correção proposta em `BookLibrarySheet.module.css`: limita altura do painel em unidades `dvh`, mantém cabeçalho e histórico em flex column, aplica `overflow-y:auto`, `min-height:0`, `touch-action:pan-y`, overscroll contido e inércia WebKit na lista de notas. Mantém estado minimizado sem área de scroll.
- Escopo: somente CSS de apresentação; `sessions.note`, persistência, backup v1 e contratos de dados não modificados; branch independente do PR #46 (Vercel).
- Aceite pendente: executar `npm ci`, `npm run verify:beta -- --full` e `node scripts/checks/verify-agent-infra.mjs`; testar no Safari e PWA iOS com dados sintéticos e muitas notas: gesto vertical dentro da lista, alcance integral da última nota, cabeçalho/fechar acessíveis, sem rolagem de fundo, sem sobreposição da navegação, estados minimizado/expandido e orientação/viewport curto. Registrar evidência antes de declarar corrigido.
- Nenhum merge, deploy, alteração em `main`, dados pessoais ou permissões. NX-01 permanece pendente.


## 2026-12-05 — NX-00
- Proprietário indicou bielaugustos/nex como repositório oficial e autorizou branch separada e pull request, sem alteração na main ou deploy em produção.
- Leitura remota seletiva confirmou versão 0.2.0-beta.1, comandos de verificação, configuração PWA, contrato inicial de backup e divergência potencial no README.
- Adicionada proposta de instruções, memória técnica, auditoria, roadmap, runbook e CI. Nenhuma mudança de funcionalidade é pretendida.
- Testes de aplicação e navegador: ainda não executados nesta sessão; consultar checks do PR.
- Próximo passo: validar NX-00, registrar resultados reais e selecionar NX-01.

## 2026-12-05 — Security Sprint 01 (NX-01/NX-03)

- PR #4 em rascunho: https://github.com/bielaugustos/nex/pull/4. Branch isolada; sem merge/deploy.
- Vite: comando dev restrito a loopback por padrão; dev:lan explícito para rede confiável. Não usar servidor vulnerável em rede não confiável. Código funcional, storage, backup, Supabase, service worker e dependências de runtime não alterados.
- Auditoria lockfile raiz em https://github.com/bielaugustos/nex/actions/runs/47476774932: 13 pacotes sinalizados (1 crítico cross-spawn; 2 altos happy-dom/ws; 9 moderados @vitest/ui, fast-uri, glob, minimatch, terser, vite, vite-plugin-pwa, vitest, workbox-build; 1 baixo serialize-javascript). Auditorias omit=dev e servidor Web Push: zero alertas conhecidos na data. Não prova ausência de vulnerabilidades. CVE-2026-140097 do Vite permanece prioridade mesmo não classificada como crítica no npm.
- Candidatos mínimos: vite 6.4.6, happy-dom 21.0.4, vitest e @vitest/ui 5.0.5; avaliar cross-spawn, fast-uri, ws, terser, serialize-javascript. Não forçar downgrade do PWA nem overrides incompatíveis.
- Tentativas 47476774932 e 47476840978: npm falhou com Cannot read properties of null (reading 'edgesOut') ao atualizar a árvore; npm ci da árvore original passou na segunda tentativa e build separado passou, mas nenhum lockfile corrigido foi gerado. 13 falhas Vitest preexistentes no baseline 47472926591.
- Próxima tentativa: alterar manifest apenas no runner, resolver lockfile com npm sem lifecycle scripts; fallback limpo apenas como candidato para revisão. Comparar resolução integral com baseline antes de incorporar. Sem --force, --legacy-peer-deps, hashes inventados ou push automatizado. Não considerar correção concluída até lockfile real ser incorporado, testes/auditorias executados e regressões classificadas.
- Validar teste de servidor, instalação PWA, timer, backup e Safari/iOS com dados sintéticos. RLS e ambiente de produção fora do escopo.

## Modelo de próxima entrada
Data / issue / branch / PR / mudança / resultado dos testes (comandos e links) / riscos / decisão pendente / próximo passo. Não inventar resultados; registrar bloqueios e verificações não executadas.

## 2026-12-05 — Consolidação NX-00 / NX-01
- PR #3 confirmado como mesclado; integridade documental aprovada. A execução 47472926591 registrou 616/629 testes aprovados (13 falhas) e não chegou ao build.
- Execução 47476997680, na branch de segurança, repetiu 616/629; a resolução npm no PR #4 continua bloqueada (47476997659). Não houve atualização de dependências confirmada.
- Este PR propõe gates independentes de CI e registra a baseline em QUALITY_BASELINE.md. Sem alterações funcionais, dependências, storage, main ou deploy. Não confundir correção de observabilidade da CI com correção dos 13 testes.
- Verificar checks deste PR; próximo trabalho funcional: classificar as 13 falhas e corrigir sem ocultá-las. Manter PR #4 separado.

## 2026-12-05 — Security Sprint 01.1 (PR #6)
- PR #4 incorporado pelo proprietário, mas sem patches. As tentativas anteriores usavam npm 10.9.9 e falhavam com edgesOut inclusive em resolução limpa; causa específica do peer set não isolada. A troca isolada para npm 11.20.0 resolveu a árvore sem --force ou --legacy-peer-deps.
- Evidência: https://github.com/bielaugustos/nex/actions/runs/47479179327 (job 145545772141, artefato 15915113676). npm ci e npm ls --all aprovados; integridade de agentes aprovada; Vitest repetiu as mesmas 13 falhas da baseline (616/629); build independente aprovado, precache 92 entradas. Teste manual Safari/iOS/offline não executado.
- Auditoria do candidato: 4 moderados, zero críticos/altos/baixos, redução de 13 para 4. Restam glob, minimatch, workbox-build, vite-plugin-pwa. A correção sugerida pelo npm envolve downgrade major de vite-plugin-pwa para 1.1.0; não aplicar sem análise de compatibilidade e testes PWA específicos. Auditorias de produção/servidor do baseline retornaram zero; revalidar no PR.
- Manifest e lockfile reais incorporados após conferência byte a byte dos hashes Git dos blobs com artefato baixado: package.json 61063395dd5a273a844e8972e0da7d22c24eaa37; package-lock.json 216c0ec2f8b8bac77a1ab3852a92cce8569d9960. 17 entradas alteradas incluindo raiz, zero removidas; sem alteração de entradas runtime ou versões de Workbox/PWA. Vite 6.4.6, happy-dom 21.0.4, Vitest e UI 5.0.5, cross-spawn 7.1.2, ws 8.23.1, fast-uri 3.1.9, terser 5.51.4, serialize-javascript 7.1.5.
- Job temporário de resolução removido após incorporação; auditoria somente leitura preservada. Checks do candidato não substituem checks do commit final. PR #6 fica em rascunho enquanto houver falhas ou riscos pendentes. Nenhuma alteração de código funcional, testes, storage ou deploy. Não fazer merge automático.

## 2026-12-05 — NX-01 (PR #7)

- PR #6 já incorporado pelo proprietário. Branch fix/nx-01-functional-regressions parte da main 5bb0b7ad24337dbe5b782e45595c5d583cef21fe. Lockfile preservado (216c0ec2f8b8bac77a1ab3852a92cce8569d9960).
- Diagnóstico: 11 testes MarkdownEditor procuravam controles inline no toolbar antigo; na interface atual a formatação está em Aa/Estilo com bloco focado. Atualizada sequência de interação, mantidas verificações de seleção de texto, teclado, toque simulado, fallback semântico, salvamento Markdown, undo/redo e movimento. Teste de seleção antiga agora exige ausência de ações sem foco e formatação de uma nova seleção distinta; teste de duplicidade exige exatamente um conjunto quando há foco.
- Modal: preferência global é usada no variant default; variantes explícitas drawer/modal prevalecem, conforme chamadas atuais em Diary, Jobs e FlashcardStudy. Acrescentados dois testes de overrides.
- Timer: oito anéis preenchem simultaneamente com início escalonado na implementação atual; teste sequencial de 12,5% substituído por verificação da animação vigente, início, progressão e limites, com um caso adicional de monotonicidade e conclusão.
- Evidências no commit 0582212e7496e5c5df3a150569af23fd4d372b9c: [CI de qualidade](https://github.com/bielaugustos/nex/actions/runs/47479956990) aprovada integralmente; 322 módulos examinados; 102/102 arquivos, 632/632 testes (antes 616/629); MarkdownEditor 40/40, Modal 4/4, RadialFocusTimer 7/7; build aprovado, precache 92 entradas. Nenhum teste desativado, nenhuma alteração em código funcional ou configuração da aplicação. [CI de segurança](https://github.com/bielaugustos/nex/actions/runs/47479957066) continua vermelha por 4 alertas moderados preexistentes da cadeia Workbox/PWA; 0 críticos/altos/baixos, 0 em produção e servidor.
- Validação de navegador real, toque em iPhone/Safari e recarga offline ainda pendentes. Manter NX-01 em revisão até checks do head final e aceite humano; não marcar itens dependentes liberados automaticamente. Antes de release: usar dados sintéticos; selecionar texto, aplicar estilos, salvar/reabrir, mover blocos, alternar modal/drawer e observar timer de 1 minuto em modo avião. Não fazer merge/deploy.

## 2026-12-05 — Security Sprint 01.2 (PR #8)

- PR #7 mesclado pelo proprietário; CI final de qualidade 47480222629 aprovada (632/632, build). PR #8 parte da main após NX-01, em branch security/workbox-hardening-01-2.
- Baseline: vite-plugin-pwa 2.0.0 -> workbox-build 7.4.1 -> glob 11.1.0 -> minimatch 10.2.6. Quatro pacotes moderados sinalizados pela auditoria; produção e servidor Web Push sem alertas.
- Correção: override restrito a workbox-build -> glob 14.0.6 -> minimatch 11.0.10. Sem downgrade, override global, --force ou --legacy-peer-deps. Versões do plugin PWA, Workbox e dependências de produção preservadas. minimatch 11.0.10 também contempla CVE-2026-141514, que afeta 11.0.6–11.0.9. Referências: https://github.com/GoogleChrome/workbox/issues/3599 ; https://github.com/isaacs/node-glob/releases/tag/v14.0.6 ; https://github.com/isaacs/minimatch/security/advisories/GHSA-3924-r96c-gp9w.
- Evidência: https://github.com/bielaugustos/nex/actions/runs/47482109275 (job 145555212019, artefato 15916746853). npm 11.20.0 isolado gerou candidato; npm ci, npm ls --all, integridade, estática (322 módulos), Vitest 632/632 em 102 arquivos e build aprovados. Auditoria do candidato: 0 alertas em todas as severidades. A auditoria do lock original na mesma execução ainda reporta 4, por isso o resultado agregado da execução inicial não é verde.
- Comparação baseline/candidato no mesmo runner: 92 URLs de precache idênticas (4407.04 KiB), 121 arquivos da aplicação com SHA-256 idêntico (excluindo sw.js e workbox-*.js), manifesto idêntico e import do nexo-push-worker.js presente. App shell index.html e arquivos referenciados existem. Não é teste de execução offline em navegador real.
- Manifest/lockfile incorporados após conferência dos hashes Git com artefato e logs: 70b3b74c70e63c2bc52f184cbc53604297feb229 e 74af70a5023418c9a2e23ef632ad3fa4ec125d6e. Cinco entradas adicionadas/alteradas e 11 removidas (pacotes obsoletos da cadeia antiga); 440 dependências no relatório npm. Job temporário removido; auditoria somente leitura preservada.
- Override major fora do range original é decisão temporária, sujeita a revisão; remover quando Workbox publicar versão compatível corrigida e repetir CI/paridade. Não declarar segurança absoluta. Validar Safari/iOS, instalação, recarga offline, atualização SW e push antes de release. Checks do head final e revisão humana pendentes nesta entrada. Sem alterações de código funcional, dados locais, testes ou configuração de produção; sem merge/deploy.

## 2026-12-05 — NX-02 (PR #9)

- Pré-requisitos: PR #8 mesclado pelo proprietário; CI final de qualidade 47482372783 e segurança 47482372779 aprovadas. Base 7f171182993989e8edd2076e6168bf8bd0ff59d4.
- Auditoria por leitura: useStored usa storageHealth e scopedStorage; escopos guest/UUID isolam chaves privadas, não criptografam dados. Corrupção de JSON bloqueia gravação automática inicial; falha de quota sinaliza erro. Backup v1 usa allowlist, não snapshot completo (fila de sync e outras chaves fora do escopo); restore substitui chaves presentes, não mescla registros, e tenta rollback se escrita falhar.
- Correções: limite de 5.000.000 bytes UTF-8 também no export; JSON compacto, mesmo envelope v1. Validação de identificadores em plan-items rejeita itens nulos/primitivos, IDs ausentes e duplicados (incluindo colisão numérico/textual), preservando registros legados esparsos e campos extras. Arquivo validado antes da confirmação; importação aborta se escopo mudar/desmontar durante leitura; restore usa escopo fixo.
- Nova suíte offlineIntegrityNX02.test.js: 19 casos sintéticos (remount do hook, consumidores locais, corrupção, round-trip com modelo real, isolamento, restauração parcial/idempotência, IDs inválidos, campos legados, UTF-8, rollback com chave nova, JSON malformado, tamanho, cancelamento e troca de conta). Nenhuma dependência, chave de produção ou dado pessoal usado.
- Primeira CI 47485349098: 648/651, 3 falhas em novos testes devido a window.confirm ausente no Happy DOM; 632 casos anteriores e 16 novos passaram. Build aprovado, 92 entradas de precache. Segurança 47485349107: zero alertas nas três auditorias. Corrigida simulação da API com descriptor restaurado após cada teste (commit 7bd12b8e0447102134a63c883b52a0b61b4d7ac0); verificar execução final, sem declarar aprovação antes do resultado.
- Riscos pendentes: AccountWorkspace verifica sessão remota com getUser e mantém loading em erro, logo reabertura offline autenticada não demonstrada. Backup não garante durabilidade após remoção/evicção de localStorage, atomicidade em encerramento abrupto ou cobertura de todas as estruturas; rollback é best effort. A validação de plan-items é estrutural mínima, não de todos os campos. Backups de dados locais com IDs inválidos podem ser recusados; não reparar silenciosamente. Restore JSON não passa por captureLocalChanges; investigar reconciliação remota em NX-03. NX-06: propor import incremental com prévia, conflitos, IDs estáveis e desfazer, sem alterar restore v1 silenciosamente.
- Teste manual antes de release: perfil de teste sem dados reais; exportar JSON com acentos/emoji e notas; fechar/reabrir PWA em modo avião; restaurar em ambiente separado, confirmar contagem e conteúdo; verificar cancelamento, arquivo inválido, retorno online e troca de conta. Não declarar iOS validado. PR #9 em rascunho, sem merge/deploy; NX-02 permanece em revisão.

## 2026-12-14 — DE-01 / NX-06 (parcial)
Importação incremental separada do restore v1: somente plan-items, prévia de novos/iguais/conflitos, IDs existentes preservados integralmente, confirmação e escopo fixo. Cinco testes sintéticos adicionados. Atualização de IDs existentes não implementada; revisão futura necessária para replanejamento. CI e Safari/iOS/offline pendentes; NX-02 mesclado, aceite manual ainda pendente. Sem merge ou deploy de produção. Rollback pré-merge: fechar PR.

## 2026-12-14 — DE-02
PR #10 mesclado pelo proprietário; CI de qualidade e segurança concluídas com sucesso; proprietário relata funcionamento. DE-02 permite selecionar mudanças de data em tarefas pendentes não recorrentes, preservando todos os demais campos. Quatro testes sintéticos escritos, execução pendente. Sem merge/deploy. Validação manual específica DE-02 pendente.

## 2026-12-14 — Correções de interface e leitura
PR #11 mesclado. Feedback do proprietário: botões sem estilo, ícone de links divergente, livro desaparece da tela Hoje. Reuso de classes da tab, LinkSimple no ArcNav e fallback para tarefa de leitura pendente persistida de dia anterior. Dois testes sintéticos escritos; CI e iOS pendentes. Não comprova correção de perda de armazenamento no mesmo dia; investigar se persistir. Sem merge/deploy.

## 2026-12-14 — DE-03
PR #12 validado pelo proprietário; alterações presentes na main. Auditoria local somente leitura de plan-items, sessions e books-library, com diagnóstico sob demanda na tab de dados. Sessões sem vínculo e atrasos são informativos, não corrupção. Divergência de leitura por título é heurística. Quatro testes sintéticos escritos; CI e iOS pendentes. Sem merge/deploy.

## 2026-12-14 — DE-04
Reconciliação monotônica de páginas por ID de livro, sem correspondência por título. Biblioteca exibe avanço derivado das tarefas; sessão de foco atualiza biblioteca; botão manual confirma recuperação histórica. Sem alterações em sessões históricas. Três testes escritos, CI/iOS pendentes. Não resolve divergências sem ID ou redução intencional de páginas. Sem merge/deploy.

## DE-06 — histórico local
Recibos de importações bem-sucedidas, até 50, por conta/dispositivo, sem conteúdo pessoal dos arquivos. Fora do backup v1; recuperação via backup existente, sem undo automático. Registro best effort após gravação, falha explicitada. Dois testes escritos; CI/iOS pendentes.

## Ajuste visual — links ArcNav
Ícone SVG artesanal de 17px, creme e lilás inspirados em GlassNotesIcon. Mantém área de toque, navegação e estados existentes. Sem alterações de dados. CI e inspeção visual iOS pendentes.

Revisão solicitada pelo proprietário: substituídas as cores creme/lilás por currentColor monocromático, mantendo 17px e traços arredondados artesanais. Validação visual pendente.

## Revisão UX — notas e links
Aplicado ExpandableTextarea aos campos de reflexão de sessão, feedback 360, referências de leitura e revisão de período. Glifo links 14px, traço fino currentColor. Título do editor Markdown e corpo contenteditable preservados. CI e inspeção visual pendentes.

## Correção — análise pessoal em Ajuda
PR #20 fechado sem merge; main ainda continha modal antigo. Reaplicado sobre main atual, prioridade do retorno Ajuda, foco no título e cache invalidado por dados/período. Teste de contrato escrito, CI e Safari pendentes.

## 2026-12-14 — ST-01
Confirmados merges #9–19, #21–22; #20 fechado sem merge. Nenhum PR aberto na consulta. Painel analítico, pipeline e componente expansível presentes na main. Roadmap reconciliado e baseline #22 registrada: 676/677, estática falhou, build e segurança aprovados. ST-02 é próximo passo; sem alteração funcional, execução local, merge ou deploy.

## 2026-12-14 — ST-02
Logs do PR #22: estática não resolve quatro imports Vite ?raw; teste de cancelamento seleciona primeiro input de arquivo, agora planejamento incremental em vez de restore. Correção restrita ao resolvedor ?raw e seletor explícito de backup no teste, sem alterar aplicação ou relaxar asserções. CI e execução local pendentes; não liberar dependentes até aceite. PR #24 documental separado.

## 2026-12-14 — Planejamento Knowledge Intelligence (KI-01–08)
PR #23 confirmado mesclado; nenhum PR aberto na consulta. Leitura seletiva de backup.js, localPipeline.js, BookLibrarySheet.jsx e EditSessionDialog.jsx confirma pontos de integração e contrato de backup v1; não comprova comportamento. Trilha registrada com critérios de aceite, dependências ST/NX/DE, preservação da fonte e privacidade. Todas as etapas bloqueadas até seus gates; ST-02 permanece prioridade. Somente documentação, sem dados pessoais, código, testes novos, migração, merge ou deploy. CI e execução local não verificadas nesta sessão. Rollback pré-merge: fechar PR.

## 2026-12-14 — ST-02.1 / ST-03 inicial
PR #26 integrado; Quality #40 e Security #38 aprovados (677/677, 112 arquivos, estática e build aprovados, zero alertas nas três auditorias). Causa das falhas anteriores não confirmada. Inventário seletivo em ST-03-COMPONENT-INVENTORY.md; cobertura incompleta e validação manual pendente. Não liberar ST-04 ou KI. Sem mudança funcional, merge ou deploy solicitado.

## ST-03 — complemento de contratos
PR #27 integrado, Quality #41 e Security #39 verdes. Contratos de diálogos, campos, ícones, editor e links detalhados no inventário; extração de GlassLinksIcon proposta como primeiro candidato ST-04. Cobertura integral e aceite manual pendentes; nenhuma alteração funcional.

## ST-03 — contrato executável de GlassLinksIcon
PR #30 integrado; Quality #44 e Security #42 aprovados. Árvore Git recursiva retornou 920 entradas sem truncamento; busca localizou BottomNav, Diary, consumidores de outros ícones em NexAssistant e testes de navegação/acessibilidade. CSS compartilhado permanece intacto. Dois testes .test.js protegem markup e botão Links antes da extração. Busca indexada não comprova ausência de referências; inventário integral e aceite manual pendentes. ST-04 permanece bloqueado. CI pendente; sem execução local, alteração funcional, merge ou deploy solicitado.

## ST-04.1 — exceção restrita autorizada pelo proprietário
PR #31 integrado; Quality #45 e Security #43 aprovados. Extração mecânica de GlassLinksIcon para módulo próprio, função preservada literalmente, reexport legado em BottomNav e import direto em Diary. LinkSimple permanece em BottomNav para tabs. Teste adicional de identidade do export legado; contratos existentes mantidos. Nenhum CSS, dado, dependência ou workflow alterado. Exceção somente ST-04.1; ST-03, ST-04 geral, ST-05 e KI continuam bloqueados. CI e Safari/iOS pendentes; sem execução local, merge ou deploy solicitado.

## ST-04.2 — exceção restrita autorizada
PR #32 integrado; Quality #46 (680/680, 113 arquivos) e Security #44 aprovados. Busca indexada e leitura de seis consumidores: Feedback360 (2 campos), EditSessionDialog, PeriodReviews (campos iterados), TaskEditorDrawer, DiaryNotes, BookTaskCard. Preservados valores controlados, callbacks, limites, keys e classes. FinishSessionDialog passa a reutilizar ExpandableTextarea mantendo reflexão opcional, classes e callback. Componente recebe vínculo aria-controls e id estável, respeitando id explícito. Teste .test.jsx excluído da configuração e dependente de biblioteca não declarada substituído por .test.js com quatro casos React/Vitest/Happy DOM, sem dependências novas. CSS, persistência, editores ricos e demais campos nativos não alterados. Busca não exaustiva; CI e validação visual Safari/iOS pendentes. ST-03, ST-04 geral, ST-05 e KI continuam bloqueados. Sem merge/deploy solicitado.

## ST-04.2.1 — correção de regressão de teste
PR #33 integrado com Quality #47: 683/684 testes, build e static aprovados, Security #45 aprovado. Happy DOM retornou rows como string; verifica-se agora o atributo HTML rows igual a '5', preservando o critério. Nenhum teste removido, código funcional ou configuração alterados. CI nova e Safari/iOS pendentes. Demais gates bloqueados; sem merge ou deploy.

## KI-00 — Books Intelligence Foundation
Auditoria seletiva, contrato proposto e fixtures sintéticas documentados. DE-08/09 sem contratos específicos encontrados; revisão pendente. Nenhum código funcional ou persistência alterado. CI pendente; sem execução local, merge ou deploy. Gates preservados.

## DE-08 — Dicionário de dados
PR #35 integrado; leitura seletiva da main e documentação de campos existentes/propostos, tipos, unidades, identidade, lacunas e aceite. Sem código, dados reais ou persistência. CI e revisão pendentes. DE-09 e KI-01–08 não liberados.

## DE-09 — contratos JSON
Schema v1 e seis fixtures sintéticas documentais; validação semântica especificada, não implementada. Sem alteração runtime, persistência ou dados reais. CI pendente; gates mantidos.

## ST-01/02 — reconciliação
PR #37 integrado; Quality #51 e Security #49 aprovados. Checklist documental criado, sem alterar workflows ou runtime. Revisão humana, CI deste PR e validação manual pendentes.

## ST-03/04 — reconciliação
PRs #32–34 integrados; CI #38 verde. Checklist documental de componentes e pendências; sem refatoração, execução local ou aceite manual. Gates mantidos.

## ST-05 — protocolo mobile
PR #39 integrado e CI verde. Dez casos manuais documentados, nenhum executado; sem mudanças runtime ou gates.

## OPS-01 — governança de deployment
Main confirmada, sem vercel.json ou workflow de deploy. Runbook e política proposta; painel, quota, SHA publicado e recuperação pendentes. Nenhum deploy ou configuração externa alterada.

## NX-02.1 — integridade de leitura
Cinco testes sintéticos de round-trip, idempotência, isolamento, rollback e rejeição de coleção inválida. Sem alteração de runtime ou backup v1. CI pendente; Safari/iOS e Vercel não verificados. Gates mantidos.

## NX-03.1 — isolamento de consumidor local
useStored vincula escopo à montagem e ignora eventos/escritas quando conta ativa diverge. Dois testes sintéticos de troca A→B e A→guest. Não altera auth, RLS, push ou backup. CI e validação manual pendentes; NX-03 geral e KI bloqueados. Limite: não cobre troca A→B→A sem remontagem nem operações fora do hook.

## NX-03.2 — verificação concorrente de identidade
Preserva epoch da invalidação antes de getUser e rejeita resposta obsoleta antes de ativar identidade. Dois testes sintéticos: logout durante verificação e resposta antiga após nova identidade. PR #43 integrado com CI verde. Escopo restrito ao helper; não comprova cobertura dos consumidores, RLS ou push. CI/manual pendentes; gates preservados.
