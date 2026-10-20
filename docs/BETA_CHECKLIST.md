# Checklist de aceitação — NEXO beta 0.2.0-beta.1

Marque cada item após verificar no dispositivo. Falhas que causam perda de dados, quebra de navegação ou candidatura indevida bloqueiam a distribuição.

## Antes de começar
- [ ] Exportar backup NEXO e verificar que o arquivo JSON foi baixado.
- [ ] Fazer commit de segurança.
- [ ] Executar `npm ci` e `npm run verify:beta -- --full` sem erros.

## Foco
- [ ] Iniciar, pausar, retomar e concluir sessão.
- [ ] Alternar abas com cronômetro ativo e confirmar continuidade.
- [ ] Recarregar página e confirmar recuperação coerente do timer.

## Hábitos
- [ ] Criar, editar e marcar um hábito; recarregar e confirmar persistência.
- [ ] Confirmar histórico e ausência de duplicações indevidas.

## Diário
- [ ] Criar e editar nota; recarregar e conferir conteúdo.
- [ ] Verificar histórico de sessões e avaliações.

## Carreira
- [ ] Completar onboarding de busca de emprego e testar acesso condicionado ao currículo.
- [ ] Testar jornada autônoma e exploratória sem acesso indevido às candidaturas.
- [ ] Criar anúncio próprio e confirmar bloqueio de candidatura ao próprio anúncio.
- [ ] Salvar, anotar, ocultar e restaurar oportunidade da comunidade.
- [ ] Ajustar preferências e conferir explicação de relevância.
- [ ] Testar importação externa apenas com feed JSON público autorizado e CORS disponível.
- [ ] Verificar feed atualizado sem apagar histórico de candidatura.

## Segurança dos dados
- [ ] Exportar backup após alterações, importar em ambiente de teste e conferir registros.
- [ ] Confirmar que preferências, interesses e vagas ocultas reaparecem após restauração.
- [ ] Simular falha de armazenamento em ambiente de desenvolvimento e conferir aviso.

## Experiência
- [ ] Navegar por Tab, setas e Enter entre as quatro telas.
- [ ] Testar larguras de 320 px, 375 px e desktop sem rolagem horizontal indevida.
- [ ] Verificar campos e erros de validação com teclado.
- [ ] Instalar PWA, abrir offline após primeiro carregamento e verificar navegação essencial.
- [ ] Repetir em Safari/iOS e Chrome/Android quando disponíveis.

## Critérios para beta
**Bloqueadores:** perda/corrupção de dados, restauração inválida, navegação impossível, candidatura não autorizada, travamento de timer, falha de build/testes.

**Não bloqueadores (documentar):** feed externo incompatível com CORS, ausência de internet para consultar feeds, diferenças cosméticas leves e funcionalidades futuras ainda não implementadas.

**Registro:** anote dispositivo, navegador, versão, passos de reprodução, resultado esperado/observado e severidade de cada problema.
