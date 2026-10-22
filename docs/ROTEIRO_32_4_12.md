# NEXO 32.4.12 — Homologação multiusuário ponta a ponta

## Princípio

Este roteiro não altera o esquema do banco, não liga sincronização automática
e não executa mutações remotas por conta própria. Use contas e registros
descartáveis. Faça backup antes dos testes de escrita.

## Pré-condições

- Etapas 32.3.7 e 32.4.1–32.4.11 aplicadas.
- `npm run build` e `node scripts/verify-sync-32_4_12.mjs` aprovados.
- Duas contas Supabase separadas, cada uma em um perfil distinto do navegador.
- Um segundo dispositivo ou perfil independente.
- Uma nota e uma sessão de foco com IDs UUID válidos.
- Operações de edição na nuvem usando revisão e RPCs condicionais.
- Não usar SQL Editor administrativo como evidência de RLS.

## Casos e evidências

Registre apenas status, contagens e códigos de erro. Não registre tokens,
emails, IDs integrais ou conteúdo pessoal.

| ID | Cenário | Resultado esperado |
|---|---|---|
| A01 | Conta A cria uma nota | Operação `pending` na conta A |
| A02 | A aprova o envio | Um registro remoto e status confirmado |
| A03 | A repete o processamento | Nenhuma duplicação |
| A04 | A recupera em segundo dispositivo | Restauração sem sobrescrita |
| A05 | B pesquisa o registro de A | Nenhum dado de A visível |
| A06 | B tenta editar ou excluir o UUID de A | Operação recusada; registro intacto |
| A07 | A edita uma nota | Revisão incrementada |
| A08 | Segundo dispositivo usa revisão antiga | Conflito sem alteração remota |
| A09 | A escolhe não enviar uma comparação | Local mantido; nuvem inalterada |
| A10 | Operação começa offline | Pendente preservada e revisão supervisionada |
| A11 | Logout de A e login B | Fila e cache de A não aparecem para B |
| A12 | Exclusão lógica descartável | `deleted_at` definido; restauração não ressuscita |
| A13 | Repetição com sessão de foco | Mesmo isolamento e proteção de revisão |
| A14 | Duas abas alteram simultaneamente | Nenhuma perda silenciosa; comportamento registrado |

## Teste negativo de RLS

Com a conta B autenticada, consulte pela API o UUID conhecido de A. O SELECT
deve retornar zero linhas ou erro de autorização; UPDATE/DELETE via RPC
autorizada também deve falhar. Não use `service_role` ou SQL Editor
administrativo para comprovar isolamento.

## Critérios de aprovação

- Os casos P0 A01–A08, A10–A13 passaram sem perdas.
- Os demais casos foram executados e eventuais problemas foram avaliados.
- Build e suíte local passaram no repositório atual.
- Nenhuma sincronização automática foi liberada antes da homologação remota.

Passar nos testes locais não equivale a homologar a instância Supabase real.

## Registro de execução

Data: ____  Commit: ____  Versão: ____

Perfil/dispositivo A: ____  Perfil/dispositivo B: ____

Casos aprovados: ____/14  Falhas: ____  Bloqueios: ____

Decisão: [ ] Aprovado em ambiente de testes [ ] Bloqueado
