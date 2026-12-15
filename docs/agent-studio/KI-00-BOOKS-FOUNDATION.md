# KI-00 — Books Intelligence Foundation

Auditoria seletiva da main b35ccd7844979e5ceaf8d8017531c2a4cceb57ce. Proposta documental autorizada, sem implementação de KI-01.

## Contratos observados
- src/models/session.js: id fornecido ou timestamp, note.trim() na criação, bookTitle/bookChapter/bookPageStart/bookPageEnd opcionais, planItemId opcional; não há bookId no retorno. Preservação exata significa o texto já armazenado, não o texto anterior ao trim de criação.
- src/features/booksnote/BookLibrarySheet.jsx: books-library, plan-items, focus-goals e sessions via useStored. ReadingNotesPanel filtra notas por títulos; isso não é identidade forte. Não converter correspondência textual em vínculo confirmado.
- BookTaskCard.jsx: título, autor, referência, tags, páginas e progresso editáveis. readingReconcile.js reconcilia por book.id único e progresso válido; readingProgress.js extrai capítulos/páginas e limita progresso.
- DiaryNotes.jsx: editor de anotações separado; não ampliar fonte inicial para diary-entries nem pages-v1.
- useStored.js: escrita com scopedStorage e captura de alterações para sincronização. Não reutilizar automaticamente para derivados privados sem revisão NX-03.
- backup.js: v1, allowlist, 5.000.000 bytes; sessions e books-library presentes. Não incluir derivados nem mudar backup.
- DE-07.md: pipeline sob demanda, snapshot e relatório separado. DE-08/09 aparecem como etapas futuras no roadmap; não foram encontrados contratos específicos na árvore docs/agent-studio. Revisão formal permanece pendente, não inferir aprovação.

## Contrato proposto (não implementado)
KnowledgeAnalysis v1: schemaVersion=1, analysisId string, source {collection:"sessions", sessionId: string ou inteiro seguro, field:"note", sha256: 64 hex}, bookLink {status:"confirmed"|"ambiguous"|"unlinked", bookId: string ou inteiro seguro ou null}, method {kind:"lexical", version:string}, createdAt ISO UTC, reviewStatus:"draft"|"accepted"|"rejected", evidence [{start,end,term}], suggestions [{id,kind,text,evidenceIndexes}].
Offsets UTF-16, intervalo semiaberto, sobre texto armazenado sem normalização. Hash SHA-256 sobre UTF-8 exato, sem trim; rejeitar strings com surrogate isolado antes de hash. Normalizar somente cópia de trabalho. Não armazenar nota inteira no derivado. Escopo de conta externo obrigatório, identidade tipada e unicidade verificada; rejeitar colisões ambíguas inclusive número/string equivalentes. Vínculo confirmado requer evidência de ID inequívoco ou confirmação humana. Estado stale/orphan calculado ao comparar fonte atual, não confiar em flag persistida. Sugestões são inferências rotuladas, não citações.
Deduplicação por escopo, identidade da fonte, hash, método/versão e vínculo confirmado; reexecução não cria duplicatas. Exclusão e troca de conta devem impedir acesso a derivados órfãos. Limites, retenção, quota e recuperação a aprovar antes de persistir. Nenhuma chave de storage nova neste PR.

## Aceite futuro
Fixtures sintéticas anexas: verificar igualdade exata antes/depois, offsets incluindo emoji, edição invalida hash, duplicatas e título ambíguo impedem vínculo, nota vazia não gera análise, exclusão/troca de conta bloqueiam acesso, cancelamento/quota não escrevem originais. Testar ausência de rede e preservação backup v1; Safari/iOS e temas na etapa UI. Fixtures são especificações, não testes executados. KI-01–08 continuam blocked; ST-01–05, NX-02, NX-03 e DE-08/09 mantidos. Sem persistência, código funcional, dependências, merge ou deploy.
