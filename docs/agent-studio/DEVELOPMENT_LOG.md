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
