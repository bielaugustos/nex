# Histórico de desenvolvimento

## 2026-12-05 — NX-00
- Proprietário indicou bielaugustos/nex como repositório oficial e autorizou branch separada e pull request, sem alteração na main ou deploy em produção.
- Leitura remota seletiva confirmou versão 0.2.0-beta.1, comandos de verificação, configuração PWA, contrato inicial de backup e divergência potencial no README.
- Adicionada proposta de instruções, memória técnica, auditoria, roadmap, runbook e CI. Nenhuma mudança de funcionalidade é pretendida.
- Testes de aplicação e navegador: ainda não executados nesta sessão; consultar checks do PR.
- Próximo passo: validar NX-00, registrar resultados reais e selecionar NX-01.

## Modelo de próxima entrada
Data / issue / branch / PR / mudança / resultado dos testes (comandos e links) / riscos / decisão pendente / próximo passo. Não inventar resultados; registrar bloqueios e verificações não executadas.

## 2026-12-05 — Consolidação NX-00 / NX-01
- PR #3 confirmado como mesclado; integridade documental aprovada. A execução 47472926591 registrou 616/629 testes aprovados (13 falhas) e não chegou ao build.
- Execução 47476997680, na branch de segurança, repetiu 616/629; a resolução npm no PR #4 continua bloqueada (47476997659). Não houve atualização de dependências confirmada.
- Este PR propõe gates independentes de CI e registra a baseline em QUALITY_BASELINE.md. Sem alterações funcionais, dependências, storage, main ou deploy. Não confundir correção de observabilidade da CI com correção dos 13 testes.
- Verificar checks deste PR; próximo trabalho funcional: classificar as 13 falhas e corrigir sem ocultá-las. Manter PR #4 separado.
