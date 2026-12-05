# Histórico de desenvolvimento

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
