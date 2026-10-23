# NEXO 34.68 — Homologação com evidências, sem liberação automática

As evidências locais opcionais ficam em `docs/beta-evidence.local.json`. Cada cenário
comprovado deve usar `{ "result": "passed", "proof": "referência sem dados privados" }`.

O diagnóstico sanitizado opcional de sincronização fica em
`docs/job-sync-review.local.json`. Não copie anúncios reais, notas, currículos ou
identificadores pessoais para esses arquivos.

Depois de executar `npm run build`, rode:

```sh
node --test tests/consolidation34_67_34_68.test.mjs
node scripts/beta-homologation-34_68.mjs
```

O comando termina com código 2 por design: ele não comprova nem aprova
automaticamente o release. O relatório gerado em
`docs/beta-homologation-report.local.json` contém somente contagens, categorias e
bloqueadores.

## Evidências necessárias

1. Conta A publica, edita e retira uma vaga; visitante acessa somente publicações aprovadas.
2. Conta B não edita ou arquiva vaga de A; o histórico privado permanece isolado.
3. Falha de rede e mudança de conta preservam o diário; retomar exige verificação.
4. Moderação, RLS, limites de postagem e recarregamento do feed em navegadores diferentes.
5. Web Push, HTTPS/PWA, restauração de backup e rollback.
6. Responsável analisa os resultados e aprova ou mantém o bloqueio fora deste script.
