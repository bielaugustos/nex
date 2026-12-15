# ST-03/04 — Reconciliação de componentes

Base c5d63d99b95ea3ae0acb058e26bfd6a04b0e8a15. PR #38 integrado; Quality #52 (49461247614) e Security #50 (49461247527) aprovados no head do PR, não execução pós-merge.

| Entrega | Evidência | Aceite restante |
|---|---|---|
| ST-04.1 | PR #32 integrado; extração GlassLinksIcon, reexport legado e teste de identidade | comparação visual Links/Notas, toque e temas |
| ST-04.2 | PR #33 integrado; ExpandableTextarea e FinishSessionDialog, aria-controls, quatro testes ativos | teclado, seleção, altura e toque iOS |
| ST-04.2.1 | PR #34 integrado; correção de asserção rows no happy-dom | revisão humana do contrato |
| Diálogos e drawers | inventário ST-03 seletivo | foco inicial/retorno, Escape, scroll, portal, fechamento externo e variantes |
| Tokens e editores | inventário ST-03 seletivo | contraste, cascata, serialização e seleção; evitar refatoração genérica |

## Checklist de saída
- [x] Integração dos PRs #32–34 confirmada.
- [x] CI de qualidade e segurança do PR #38 aprovada.
- [ ] Inventário completo de consumidores indiretos e tokens.
- [ ] Aceite visual das duas extrações em Safari/iOS e temas.
- [ ] Revisão humana de escopo ST-03/04 e decisão sobre refatorações restantes.

Não inferir equivalência visual da CI. Não iniciar consolidação de modais ou editores sem testes específicos e autorização. ST-03/04 geral, ST-05, NX e KI permanecem com gates existentes. Nenhuma alteração funcional ou de workflow. CI deste PR pendente; sem execução local/manual.
