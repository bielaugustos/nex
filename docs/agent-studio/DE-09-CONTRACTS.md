# DE-09 — Contratos de conhecimento

Proposta documental baseada em DE-08 e KI-00. JSON Schema Draft 2020-12, versão 1, objetos fechados. Vocabulário provisório de sugestões: concept, study, flashcard, task. Nenhuma ação automática. Validar format date-time explicitamente (não apenas anotação).

## Validação semântica obrigatória futura
Resolver conta ativa antes da fonte; ID tipado único, rejeitar colisões número/string. Rejeitar nota vazia e surrogate isolado. SHA-256 UTF-8 exato sem trim. Offsets UTF-16: start < end <= comprimento, não cortar surrogate, slice igual ao termo. Índices de evidência existentes, IDs de sugestões únicos. Confirmar livro por identidade inequívoca ou ação humana. Hash divergente = stale; fonte ausente = orphan, impedir acesso. Deduplicar por conta, fonte, hash, método/versão e vínculo confirmado. Não confiar em dados importados. Nenhuma escrita em originais.

Fixtures documentais: seis casos, não testes executados. Acrescentar testes de emoji, conta, exclusão, duplicação, cancelamento e quota antes de KI-01. Limites de tamanho, retenção, cardinalidade máxima e recuperação pendentes de aprovação; não usar schema como autorização de persistência. Backup v1 intacto. Sem dependências, código runtime ou rede. DE-09 in-progress; ST/NX/KI gates mantidos. CI e revisão humana pendentes.

