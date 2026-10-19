# NEXO — Etapa 27: Compatibilidade entre perfil e oportunidades

## Escopo

- Exibe uma análise dentro dos detalhes de oportunidades acompanháveis.
- A análise aparece somente na jornada de emprego com currículo completo.
- Usa as informações declaradas no perfil profissional:
  - título profissional;
  - resumo;
  - experiência, projetos ou voluntariado;
  - formação;
  - área;
  - cargo desejado;
  - habilidades destacadas e habilidades legadas.
- Compara essas informações com os requisitos cadastrados em **Preparar candidatura**.
- Apresenta requisitos identificados, requisitos não identificados e uma proporção descritiva.
- Não é uma nota de aptidão, recomendação ou decisão de candidatura.
- Quando não existem requisitos cadastrados, não apresenta porcentagem inventada.
- Não interpreta a descrição livre da oportunidade como requisito.
- Não pesquisa oportunidades externas.
- Não envia currículos ou candidaturas.
- Não altera etapas do funil nem modifica o perfil profissional.

## Jornadas

A compatibilidade está disponível somente para:

- Primeiro emprego;
- Transição de área;
- Crescimento profissional.

As jornadas de trabalho independente e exploração continuam sem portal de oportunidades.

## Origem das oportunidades

No modo local-first, as oportunidades são classificadas pelo campo `source`:

| Origem | Rótulo | Permissões |
|---|---|---|
| `manual` | Criada por mim | Editar, excluir e acompanhar |
| `community` | Compartilhada | Ver detalhes, acompanhar e preparar candidatura |
| `seed` ou origem ausente | Exemplo | Somente leitura |

O formulário de nova oportunidade permite registrar uma oportunidade criada pelo próprio usuário ou uma oportunidade compartilhada. Sem autenticação ou servidor, a opção compartilhada é uma representação local no dispositivo.

## Compatibilidade

1. Complete o onboarding do perfil profissional.
2. Preencha os campos exigidos para liberar a jornada de emprego.
3. Abra uma oportunidade criada ou compartilhada.
4. Cadastre requisitos em **Preparar candidatura**, como `React` e `Python`.
5. Salve a preparação.
6. Consulte o card **Compatibilidade com o perfil**.

A comparação é textual e conservadora. Um requisito só é identificado quando aparece explicitamente nas informações declaradas no perfil. Revise todos os resultados manualmente.

## Acompanhamento da candidatura

As situações de candidatura pertencem à pessoa que está buscando a oportunidade, não ao registro público da oportunidade.

O usuário pode acompanhar:

- Interesse;
- Candidatura preparada;
- Candidatura enviada;
- Entrevista;
- Encerrada;
- Observações e histórico de mudanças.

O criador de uma oportunidade compartilhada não recebe automaticamente dados das candidaturas de outros usuários. No modo local, o acompanhamento permanece salvo no próprio dispositivo.

## Compatibilidade com dados anteriores

- Vagas existentes continuam preservadas em `nexo_jobs`.
- O campo `source` ausente continua sendo tratado como oportunidade de exemplo.
- O perfil profissional permanece em `nexo_professional-profile`.
- A preparação e os requisitos continuam dentro de `applicationPreparation`.
- Nenhuma migração ou integração externa é necessária nesta etapa.

## Limites atuais

Esta versão não possui autenticação, usuários remotos ou banco compartilhado. Portanto, a distinção entre criador e pessoa que acompanha é aplicada localmente e prepara a estrutura para uma futura camada remota sem misturar os dados públicos da oportunidade com o acompanhamento individual.
