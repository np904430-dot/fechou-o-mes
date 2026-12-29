# O que foi pedido ao Lovable

A especificação completa está em [ESPECIFICACAO-LOVABLE.md](ESPECIFICACAO-LOVABLE.md).

## 1. Dúvidas antes de construir (27/12/2026)

No modo Chat, o Lovable leu a especificação, confirmou os valores da tabela de aceite e fez cinco perguntas. As respostas entraram na especificação: o que pode virar real e como arredondar, quais períodos o chat entende, o que o "De onde veio" mostra nos saldos, quais erros tratar e a escolha por uma página própria.

## 2. Primeira construção (27/12/2026)

Usou os 5 créditos gratuitos do dia e parou no meio. Segundo o Lovable, ficaram prontos os dados, os cálculos em centavos, a interpretação das perguntas e os componentes das respostas e do histórico. Faltaram a tela principal, os estilos, os testes e a validação no navegador.

## 3. Pedido de continuação (enviado em 27/12/2026, às 22h)

Com os créditos do dia renovados, o Lovable montou a tela principal e os estilos, e informou que escreveu e rodou os testes. Os créditos acabaram de novo. O app abre com a saudação, as cinco sugestões e o histórico. As respostas ainda não foram conferidas por nós.

> Continue a Etapa 1 de onde parou, seguindo a especificação já anexada. Não refaça o que está pronto. Nesta ordem: 1) corrija erros de tipagem que impeçam o app de abrir; 2) monte a tela principal do chat, abrindo direto nela, com a saudação, as cinco sugestões, o campo fixo, "Nova conversa" e o histórico; 3) aplique os estilos, inclusive em 360 px de largura; 4) escreva e rode os testes com os valores da tabela de aceite. Não publique e não ative backend, login nem IA. Se os créditos acabarem, deixe o app abrindo e diga o que falta.

## 4. Teste na prévia (27/12/2026, à noite)

As 11 perguntas da tabela de aceite foram feitas no app, no computador, e todas responderam com os valores esperados. Dois defeitos apareceram:

1. **O cursor sai do campo depois de cada resposta.** Quem digita a próxima pergunta sem clicar no campo perde letras ou a pergunta inteira.
2. **A tabela de saldos fica apertada em 360 px.** Não há rolagem lateral, mas palavras como "Depósito" quebram no meio e os valores encostam na borda.

## 5. Pedido de correção (enviado em 29/12/2026)

Os dois defeitos foram corrigidos. Refizemos as 11 perguntas em sequência, clicando no campo só uma vez: as 11 responderam certo e nenhuma letra se perdeu. Na largura de celular, os saldos aparecem em cartões e nada passa da tela.

> Corrija só estes dois pontos, sem mudar cálculos, dados ou o resto da tela. 1) Depois de cada resposta, devolva o foco ao campo de mensagem e não descarte o que a pessoa digitar enquanto a resposta carrega. 2) Em telas de até 480 px, mostre os saldos em cartões, um por conta, com tipo, saldo atual e disponível em linhas separadas, sem quebrar palavras no meio. Rode os testes que já existem. Não publique e não ative backend, login nem IA.

## 6. Troca do nome (29/12/2026)

O app nasceu com outro nome, "Sobrou Quanto". Antes de publicar, uma busca mostrou um app de finanças com nome quase igual, e a troca foi feita para "Fechou o Mês".

> Troque o nome do app de "Sobrou Quanto" para "Fechou o Mês" em todos os lugares visíveis: cabeçalho, nome do assistente nas respostas, título da aba e textos de acessibilidade. Troque também o nome deste projeto para "Fechou o Mês". Não mude as perguntas, como "Quanto sobrou este mês?", nem os cálculos, os dados, o visual ou a chave que guarda o histórico no navegador. Rode os testes. Não publique e não ative backend, login nem IA.

## 7. Publicação (29/12/2026)

App publicado em <https://fechou-o-mes.lovable.app>. As 11 perguntas de aceite responderam certo no endereço público.
