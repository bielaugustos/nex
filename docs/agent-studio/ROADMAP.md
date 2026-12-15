# Roadmap — preparação de MVP

Fila inicial proposta, ordenada por risco. Status: todo / in-progress / blocked / verified. Apenas um item ativo por agente; não iniciar item dependente antes de resolver bloqueios. Não há datas de release prometidas.

| ID | Prioridade | Entrega | Aceite / evidência | Dependência | Status |
|---|---|---|---|---|---|
| NX-00 | P0 | Infra de agentes + CI | PR com memória, CI e verificação de infraestrutura; revisão humana | — | verified |
| NX-01 | P0 | Baseline de qualidade | npm ci, verify:beta -- --full e teste de infraestrutura com resultados registrados; classificar falhas | NX-00 | in-progress |
| NX-02 | P0 | Integridade offline e backups | Dados sintéticos sobrevivem recarga, export/import; inválidos rejeitados; sem perda/duplicação | NX-01 | in-progress |
| NX-03 | P0 | Segurança e privacidade | Revisão de auth, armazenamento, push e RLS quando aplicável; riscos e correções testadas | NX-01 | todo |
| NX-04 | P1 | PWA e timer | Instalação, offline, retomada de timer e atualização de SW verificados em browser e iOS quando disponível | NX-02 | todo |
| NX-05 | P1 | Experiência mobile | Navegação, foco, regras, notas, vagas, tarefas e acessibilidade validados; regressões documentadas | NX-01 | todo |
| NX-06 | P1 | Importação de planejamento | Inspecionar contrato real de tasks e backup; proposta de import não destrutivo, IDs estáveis, preview e testes; aprovação antes de alterar formato | NX-02 | todo |
| NX-07 | P1 | Documentação e operação | README e mapa de recursos locais/remotos atualizados com evidências; manual de suporte | NX-01 | todo |
| NX-08 | P1 | Candidato a MVP | Gates verdes, validação de usuário e riscos remanescentes aceitos; release proposta em PR | NX-02 a NX-07 | todo |

## Evidência e bloqueios (2026-12-05)
- NX-00: [PR #3](https://github.com/bielaugustos/nex/pull/3) incorporado; teste de integridade passou. Isto não significa que a aplicação esteja aprovada.
- NX-01: PR #7 mesclado pelo proprietário; [CI final](https://github.com/bielaugustos/nex/actions/runs/47480222629) aprovou 632/632 e build. Validação manual Safari/iOS/offline pendente; não liberar automaticamente etapas dependentes sem revisar seus critérios. Ver [QUALITY_BASELINE.md](QUALITY_BASELINE.md).
- Security Sprint 01: PR #8 mesclado pelo proprietário; [CI final de qualidade](https://github.com/bielaugustos/nex/actions/runs/47482372783) e [segurança](https://github.com/bielaugustos/nex/actions/runs/47482372779) aprovadas. Override Workbox temporário; 0 alertas npm não equivale a segurança absoluta. NX-03 ainda exige revisão de auth/storage/push/RLS.
- NX-02: [PR #9](https://github.com/bielaugustos/nex/pull/9) em rascunho; 19 testes sintéticos e proteções de backup v1. Primeira CI 648/651 (3 falhas no mock de confirm, corrigido); build e segurança passaram. Conferir checks finais, validação Safari/iOS/offline e riscos de reabertura autenticada. NX-06 conserva escopo incremental.
- Os itens posteriores conservam os pré-requisitos e não estão liberados por esta atualização.

Fora do escopo inicial: expansão de funcionalidades antes da estabilidade, troca de stack, publicação App Store, pagamentos, migrações destrutivas, acesso a dados de produção. O proprietário decide mudanças de escopo.


## Reconciliação — 2026-12-14 (ST-01)

Estado de integração confirmado via GitHub; merge não equivale a aceite técnico.
| Entrega | PR | Estado |
|---|---|---|
| NX-02 — backup | [#9](https://github.com/bielaugustos/nex/pull/9) | integrado; aceite técnico não inferido |
| DE-01 — importação incremental | [#10](https://github.com/bielaugustos/nex/pull/10) | integrado; aceite técnico não inferido |
| DE-02 — replanejamento | [#11](https://github.com/bielaugustos/nex/pull/11) | integrado; aceite técnico não inferido |
| FIX — leitura e interface | [#12](https://github.com/bielaugustos/nex/pull/12) | integrado; aceite técnico não inferido |
| DE-03 — qualidade | [#13](https://github.com/bielaugustos/nex/pull/13) | integrado; aceite técnico não inferido |
| DE-04 — leitura | [#14](https://github.com/bielaugustos/nex/pull/14) | integrado; aceite técnico não inferido |
| DE-05 — análise | [#15](https://github.com/bielaugustos/nex/pull/15) | integrado; aceite técnico não inferido |
| DE-06 — histórico | [#16](https://github.com/bielaugustos/nex/pull/16) | integrado; aceite técnico não inferido |
| DE-07 — pipeline | [#17](https://github.com/bielaugustos/nex/pull/17) | integrado; aceite técnico não inferido |
| UX — links | [#18](https://github.com/bielaugustos/nex/pull/18) | integrado; aceite técnico não inferido |
| UX — campos expansíveis | [#19](https://github.com/bielaugustos/nex/pull/19) | integrado; aceite técnico não inferido |
| UX — análise na ajuda | [#20](https://github.com/bielaugustos/nex/pull/20) | fechado sem merge; substituído pelo #22 |
| UX — revisão de campos e links | [#21](https://github.com/bielaugustos/nex/pull/21) | integrado; aceite técnico não inferido |
| UX — análise na ajuda (reaplicação) | [#22](https://github.com/bielaugustos/nex/pull/22) | integrado; aceite técnico não inferido |

PR #22: proprietário confirmou conclusão manual; painel presente na main. CI de qualidade do head falhou (676/677 testes, estática falhou, build aprovado); segurança aprovada. Ver [qualidade](https://github.com/bielaugustos/nex/actions/runs/49416826711) e [segurança](https://github.com/bielaugustos/nex/actions/runs/49416826700). Não liberar expansão antes de classificar e corrigir regressões.

| ID | Prioridade | Entrega | Dependência | Status |
|---|---|---|---|---|
| ST-01 | P0 | Reconciliar documentação e PRs | — | in-progress (revisão do PR) |
| ST-02 | P0 | Restabelecer baseline de qualidade e classificar falhas | ST-01 | todo |
| ST-03 | P1 | Inventário de duplicações e componentes | ST-02 | blocked |
| ST-04 | P1 | Padronização incremental de componentes | ST-03 | blocked |
| ST-05 | P1 | Critérios de regressão e aceite mobile | ST-04 | blocked |

Fases posteriores propostas: segurança/privacidade, design system mobile, DE-08 a DE-15, assistente local, integrações e distribuição. Escopo e dependências detalhados somente após baseline estável.


## Knowledge Intelligence (KI) — trilha autorizada para planejamento

Objetivo: transformar notas de leitura em conhecimento revisável, sem substituir a escrita do usuário. Fonte inicial: sessions.note, vinculada à biblioteca quando a identidade do livro for inequívoca. Reutilizar pipeline local e componentes existentes; nenhuma migração obrigatória. Todas as etapas abaixo permanecem blocked até aceite de ST-01 a ST-05, baseline verde e revisão de integridade offline (NX-02); revisar dicionário/schema DE-08/09 antes de persistir derivados. NX-03 é gate adicional para persistência privada e qualquer integração externa. Merge do PR #23 confirmado; não implica aprovação dos gates.

| ID | Prioridade | Entrega | Aceite / evidência | Dependência | Status |
|---|---|---|---|---|---|
| KI-01 | P1 | Modelo e rastreabilidade | Contrato versionado separado, referência estável à sessão/campo, hash do texto exato, método e data; testes de identidade, duplicatas, edição, exclusão e isolamento; sem alteração da fonte | ST-01–05, NX-02, NX-03, DE-08/09 | blocked |
| KI-02 | P1 | Interface individual em Notas/biblioteca | Abas original/análise/estudar, expansão, estados vazio/erro/desatualizado, navegação e acessibilidade; Safari/iOS, tema claro/escuro e offline com dados sintéticos; sem análise simulada apresentada como real | KI-01 | blocked |
| KI-03 | P1 | Processamento textual offline | Extração determinística de termos em pt-BR, evidências com offsets verificáveis, normalização somente em cópia, tratamento de acentos/emoji, notas vazias e limites de tamanho; nenhuma rede | KI-01, KI-02 | blocked |
| KI-04 | P1 | Revisão de conceitos e glossário | Distinguir ocorrência textual de interpretação; evidências e fontes de definições; aceitar/rejeitar/complementar sugestões separadamente; sem pontuação cognitiva ou afirmações sem suporte | KI-03 | blocked |
| KI-05 | P2 | Flashcards e tarefas sugeridos | Prévia editável, confirmação explícita, cancelamento sem escrita, vínculo à análise, deduplicação e isolamento; testar criação e reexecução | KI-04 | blocked |
| KI-06 | P2 | Grafo de conhecimento | Relações com evidências, tipo e método; distinguir coincidência lexical de relação semântica; navegar à fonte, tratar vínculos órfãos e livros ambíguos; medir desempenho mobile | KI-04, KI-05 | blocked |
| KI-07 | P2 | Histórico e exportação | Histórico de análises por versão, sinalização de desatualização, exclusão de derivados, exportação separada versionada e validação de round-trip sintético; backup v1 intacto salvo aprovação explícita de novo contrato | KI-01–06, NX-02 | blocked |
| KI-08 | P3 | Inteligência semântica opcional | Avaliar embeddings/modelos locais com limites de memória e bateria; externo somente após consentimento por operação, prévia dos dados e destino, cancelamento, minimização e revisão de segurança; fallback offline e proveniência de modelo | KI-07, NX-03 | blocked |

### Regras transversais de aceite

- Original preservado byte a byte por operações de análise; edição/exclusão explícita pelo usuário continua disponível. Hash detecta mudança, não recupera texto anterior; snapshots de versões somente mediante política de retenção aprovada. Análises antigas não são apresentadas como atuais.
- Separar fonte, evidência literal e inferência. Guardar ID da análise, versão de schema, referência à sessão, hash, versão do algoritmo/modelo, data e estado de revisão. Não inventar página, autor, citação ou vínculo de livro. Vínculo ambíguo requer confirmação.
- Dados derivados são privados, isolados por conta, excluíveis e não sincronizados nem enviados externamente por padrão. Exclusão da fonte deve permitir remoção dos derivados, sem retenção oculta. Falha de quota, cancelamento, troca de conta ou processamento interrompido não altera originais.
- Nenhuma ação automática sobre notas, tarefas ou flashcards; sugestões são rascunhos até confirmação. Não usar notas reais, backups pessoais ou segredos em fixtures, logs ou documentação.
- Antes de persistência, aprovar limites, retenção e estratégia de recuperação; enquanto KI-07 não estiver disponível, não prometer portabilidade dos derivados. Preservar contrato backup v1 (allowlist e limite de 5 MB). Não adicionar dependências, serviços, custos ou permissões sem aprovação.
- Cada sprint requer PR isolado, testes sintéticos, gates existentes verdes, validação manual aplicável e registro de evidências. Não confundir análise lexical offline com interpretação por LLM; rotular capacidades e limitações. Nenhuma data de release prometida.

### KI-00 — preparação documental autorizada
Auditoria, proposta de contrato e fixtures sintéticas em [KI-00](KI-00-BOOKS-FOUNDATION.md). Status in-progress (revisão documental). Não libera KI-01 nem altera gates.

### DE-08 — dicionário de dados (escopo livros/KI)
Status in-progress: [dicionário](DE-08-DATA-DICTIONARY.md) para revisão. DE-09 formalizará schemas após revisão; nenhum gate liberado.

### DE-09 — contratos JSON
In-progress: [contrato](DE-09-CONTRACTS.md), schema e fixtures documentais. Revisão e validação pendentes; nenhum gate liberado.

### ST-01/02 — reconciliação atual
Checklist e evidências em [ST-01/02](ST-01-02-ACCEPTANCE.md). ST-01 em revisão; ST-02 in-progress, CI verde, aceite pendente. Demais gates preservados; este registro não libera KI.

### ST-03/04 — reconciliação
[Checklist](ST-03-04-RECONCILIATION.md): exceções ST-04.1/2/2.1 integradas; aceite manual e inventário restante pendentes. Gates gerais inalterados.

### ST-05 — protocolo de aceite mobile
[Protocolo](ST-05-MOBILE-ACCEPTANCE.md) com dez casos manuais pendentes. Preparação documental; status blocked preservado.

### OPS-01 — governança de deployment (P0 operacional)
In-progress: [runbook](OPS-01-DEPLOYMENT-GOVERNANCE.md). Diagnóstico Vercel e política de triggers pendentes; gates existentes preservados.
