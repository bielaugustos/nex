# DE-08 — Dicionário de dados: leitura e conhecimento

Base auditada: cdb1a9dc29ce667bd59a916e3c71ba8c119ae401. Escopo seletivo do domínio livros, não inventário integral do NEXO. Contratos observados são descrições, não validação de todos os registros legados. Propostas não autorizam persistência.

## Dados existentes
| Coleção / campo | Tipo observado na criação | Semântica / restrição |
|---|---|---|
| books-library.id | string | custom-timestamp; verificar unicidade, não regenerar |
| title, author | string | obrigatórios no formulário, trim |
| shortTitle, genre, reference | string | apresentação/referência; não identificadores |
| year | number | ano corrente na criação, não assumir publicação |
| tags | string[] | até 5 no formulário de biblioteca |
| currentPage, totalPages | number | páginas; zero total significa desconhecido; verificar limites |
| progress | number | percentual; reconciliar apenas por ID único |
| reading, status | boolean, string | status reading/later/completed; não presumir equivalência |
| cover, coverText, coverColor, paletteKey | string | apresentação, fora de identidade |
| currentChapter | string opcional | marcador de leitura, não entidade de capítulo |
| sessions.id | fornecido ou timestamp | verificar string não vazia ou inteiro seguro antes de derivar; legado pode divergir |
| timestamp | number | epoch ms |
| title, category | string | título obrigatório, categoria permitida |
| note | string | trim na criação; preservar texto armazenado exatamente |
| minutes, actualSeconds | number | minutos e segundos respectivamente; actualSeconds opcional |
| rating | integer ou null | 1–5 ou null |
| focusName, focusId, focusColor, planItemId | opcionais | contexto; não provar vínculo por título |
| bookTitle, bookChapter | string opcional | texto, não ID |
| bookPageStart, bookPageEnd | number opcional | modelo aceita números finitos; validar intervalo antes de uso analítico |
| plan-items.id, title, notes | ID, string, string | título até 120; notas até 20000; fonte distinta de sessions.note |
| plan-items.date, targetMinutes, priority, completed, createdAt | string, integer/null, enum, boolean, number | data local ou vazia; meta 1–480; prioridade alta/media/baixa; epoch ms |
| plan-items.deckId | string opcional | vínculo com deck, não com análise |
| flashcards.id, deckId | ID | cartão e deck; não há analysisId em createCard |
| front, back, language, example, hint | string | frente obrigatória; verso obrigatório salvo translateLater |
| tags, linkId, translateLater | array, ID/null, boolean | tags até 10; link não equivale a proveniência KI |
| box, dueAt, hits, misses, repetitions, reviewHistory, createdAt | number, data local, números, array, ISO | box 1–5; histórico de revisão existente |
| flashcard-decks.id, name, color, icon, sourceLang, destLang | ID e strings | nome até 40; idiomas suportados pelo modelo |

Fontes: src/features/booksnote/BookLibrarySheet.jsx, BookTaskCard.jsx; src/models/session.js, plan.js, flashcard.js; src/lib/readingProgress.js, readingReconcile.js, backup.js; src/hooks/useStored.js; KI-00-BOOKS-FOUNDATION.md. A criação de plan-item não prova que todos os campos de tarefas legadas ou book embutido sejam preservados. Inventário de todos os produtores/consumidores pendente.

## Entidades propostas, sem chave de armazenamento
| Entidade / campo | Tipo | Regra |
|---|---|---|
| SourceNote.collection, field | constantes sessions, note | referência virtual, não duplicar texto |
| SourceNote.sessionId | string não vazia ou inteiro seguro | identidade tipada; colisão número/string bloqueia |
| SourceNote.sha256 | string 64 hex minúsculos | UTF-8 exato, sem trim; rejeitar surrogate isolado |
| KnowledgeAnalysis.schemaVersion, analysisId | inteiro 1, string | versão e ID estável |
| source | SourceNote | obrigatório, mesmo escopo |
| bookLink.status, bookId | confirmed/ambiguous/unlinked, ID/null | ID apenas se confirmado; sem inferência por título |
| method.kind, version | lexical, string | versão do algoritmo |
| createdAt, reviewStatus | ISO UTC, draft/accepted/rejected | não confundir revisão com atualidade |
| evidence[].start/end/term | inteiros, string | offsets UTF-16 semiabertos, slice exato, não cortar surrogate |
| suggestions[].id/kind/text/evidenceIndexes | string, string, string, integer[] | índices válidos; vocabulário kind a fechar DE-09 |
| Concept | proposta de visão derivada | termo, evidências, revisão; schema futuro KI-04 |
| FlashcardSuggestion | proposta de rascunho | frente/verso, referência à análise; confirmação antes de createCard |
| KnowledgeRelation | proposta futura | IDs de conceitos, método, evidências; distinguir lexical/semântico |

## Regras e lacunas
Escopo de conta externo obrigatório; dados privados sem sincronização por padrão. Não copiar IDs entre contas. Relação sessão-livro opcional; títulos iguais não confirmam identidade. Derivados stale/orphan calculados a partir da fonte atual. Deduplicação por escopo, fonte tipada, hash, método/versão e vínculo confirmado. Backup v1 e limite 5 MB intactos. Não usar diary-entries/pages-v1 como fonte nesta fase. DE-09 deve formalizar schema, limites, validação semântica, estados, cardinalidade e fixtures negativas; retenção, quota, exclusão e recuperação exigem revisão NX-02/NX-03. Nenhum dado real lido.

## Aceite
Revisar campos contra produtores e consumidores, distinguir observado/proposto, registrar ambiguidades, validar exemplos sintéticos em DE-09, não modificar código nem persistência. CI documental pendente; nenhum teste local. DE-08 in-progress até revisão humana. KI-01–08 e gates ST/NX preservados.
