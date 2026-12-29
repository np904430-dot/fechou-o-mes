# Especificação do chat para o Lovable

Cole no Lovable tudo o que está abaixo da linha. Mande primeiro no modo de conversa, tire as dúvidas dele e só depois peça para construir.

---

Crie um web app em português do Brasil chamado **Fechou o Mês**: um chat em que a dona de um ateliê de doces, registrada como MEI, pergunta sobre o dinheiro do negócio e recebe a resposta em linguagem simples.

## Contexto

- É um projeto de estudo. Todos os dados são fictícios e imitam o formato da Plaid Sandbox.
- O cenário é o app que ela já usa para tocar o negócio, na hora de decidir uma compra ou um gasto. Nesta etapa, faça uma página própria e independente, não um componente embutido nem iframe.
- Construa **somente a Etapa 1**: interface com dados locais, sem login, sem backend, sem banco de dados, sem modelo de IA e sem pedir credenciais.

## Interface

- Abra direto no chat. Não faça landing page.
- Mostre sempre, no topo: "Demonstração · Dados fictícios · Referência: 27/12/2026".
- Nunca escreva "Conectado", "Ao vivo" nem algo que sugira ligação com um banco.
- Visual limpo: fundo claro, texto escuro com bom contraste e uma cor de destaque, azul-petróleo. Não use logo nem cores de banco real.
- Campo de mensagem fixo embaixo, com botão de enviar. Enter envia e Shift+Enter quebra a linha. Mensagem vazia não é enviada.
- O carregamento dura menos de meio segundo.
- Trate só erros reais e não simule falhas. Se o navegador bloquear o armazenamento, o chat continua funcionando e avisa que o histórico não será salvo.
- Botão "Nova conversa" e lista de conversas anteriores. Guarde o histórico só no navegador e dê a opção de apagar.
- Funcione bem em celular de 360 px de largura, sem rolagem lateral, e também em desktop.
- Tudo deve ser usável pelo teclado, com foco visível.

Saudação: "Oi! Eu mostro para onde foi o dinheiro do ateliê. O que você quer saber?"

Sugestões clicáveis, que enviam a pergunta de verdade:
1. Quanto sobrou este mês?
2. Para onde foi o dinheiro este mês?
3. Quais são os meus saldos?
4. Quais foram as últimas transações?
5. Quanto sobrou este mês em reais?

## O que o chat responde

| Assunto | Resposta |
|---|---|
| Contas e saldos | Tabela com conta, tipo, saldo atual e disponível, separando dinheiro, dívida e crédito |
| Últimas transações | As 5 mais recentes, com data, descrição, valor, conta e situação |
| Transações por período | Lista do mês ou do intervalo pedido |
| Resumo do mês | Quanto entrou, saiu e sobrou |
| Gastos por categoria | Tabela e gráfico de barras simples, do maior para o menor |
| Valor em reais | Valor convertido, com a cotação e a data usadas |

Reconheça as perguntas por regras no código, aceitando variações comuns, com ou sem acento. "Hoje" é sempre 27/12/2026. Entenda estes períodos:

- "este mês" e "mês passado";
- o nome do mês, com ou sem ano. Sem ano, use a ocorrência mais recente que já começou: "janeiro" é janeiro de 2026;
- "últimos 30 dias", de 28/11/2026 a 27/12/2026, com as duas datas incluídas;
- intervalos como "de 10/11 a 05/12", com as duas datas incluídas. Sem ano, use 2026.

Para qualquer outro período, explique quais formatos você aceita.

Se não entender, diga o que consegue responder e mostre as sugestões. Se o período não tiver dados, informe os meses disponíveis: outubro, novembro e dezembro de 2026. Nunca responda zero nesse caso.

Embaixo de cada resposta com números, inclua "De onde veio": o período, quantas transações entraram na conta e o cálculo feito. Nos saldos, mostre quais contas foram somadas. Na conversão, mostre a fórmula, a cotação e a data.

## Regras dos dados

- `amount` positivo é saída e negativo é entrada. Na tela, escreva "Entrou" ou "Saiu", sem mostrar o sinal cru.
- Transações com `pending: true` aparecem na lista com a etiqueta "Pendente", mas não entram nos totais.
- Entrada é a categoria `INCOME`. Todo o resto é gasto. O estorno vem negativo e desconta da própria categoria.
- Sobra do mês não é saldo da conta. Não misture os dois.
- No cartão, `current` é dívida e `available` é limite de crédito. Nunca some isso ao dinheiro disponível.
- Moeda original: dólar, no formato "US$ 1.234,56". Só converta quando a pessoa pedir.
- Conversão: use a cotação fixa de R$ 5,6779 por dólar, de 24/12/2026, venda, Banco Central do Brasil. Mostre a cotação e a data, e não diga que ela é atual.
- Podem ser convertidos: resumo do mês, saldos e gastos por categoria. As transações aparecem só em dólar.
- Converta o total já calculado e arredonde uma única vez, com meio centavo para cima. Nas categorias, converta o total de cada linha e, separadamente, o total geral; se a soma das linhas diferir por centavos, avise que é arredondamento.
- Todo número sai dos dados abaixo e é calculado no código. Some em centavos inteiros. Não invente transações, categorias, hábitos nem conselhos de investimento.
- O app só consulta. Não crie pagamento, transferência nem contratação de crédito.

Nomes das categorias:

| Código | Nome na tela |
|---|---|
| `GENERAL_MERCHANDISE` | Materiais e compras |
| `RENT_AND_UTILITIES` | Aluguel e contas |
| `GENERAL_SERVICES` | Serviços e anúncios |
| `TRANSPORTATION` | Entregas e transporte |
| `GOVERNMENT_AND_NON_PROFIT` | Impostos |
| `BANK_FEES` | Tarifas do banco |

## Organização do código

- TypeScript, com os dados em arquivos próprios.
- Uma camada de serviço (`listarContas`, `listarTransacoes`, `resumirMes`, `somarPorCategoria`) separada da interface, para trocar os dados locais por um backend depois.
- Testes automáticos para os cálculos, com os valores da tabela de aceite.

## Critérios de aceite

| Pergunta | Resultado exato |
|---|---|
| Quanto sobrou este mês? | Entrou US$ 3.350,25, saiu US$ 1.119,35, sobrou US$ 2.230,90 |
| Quanto sobrou em novembro? | Entrou US$ 2.340,75, saiu US$ 952,40, sobrou US$ 1.388,35 |
| Quanto sobrou em outubro? | Entrou US$ 2.050,50, saiu US$ 776,25, sobrou US$ 1.274,25 |
| Para onde foi o dinheiro este mês? | Materiais 520,80; aluguel 400,00; anúncios 90,00; entregas 88,45; impostos 15,10; tarifas 5,00 |
| Quanto sobrou este mês em reais? | R$ 12.666,83, com a cotação de 5,6779 de 24/12/2026 |
| Quais são os meus saldos? | Dinheiro disponível US$ 6.123,50; dívida no cartão US$ 320,00; crédito disponível US$ 1.680,00 |
| Quais são os meus saldos em reais? | Dinheiro disponível R$ 34.768,62 |
| Quanto sobrou nos últimos 30 dias? | Entrou US$ 3.350,25, saiu US$ 1.124,35, sobrou US$ 2.225,90 |
| Quais foram as últimas transações? | Embalagens de 27/12 em primeiro, com a etiqueta "Pendente" |
| Quanto sobrou em janeiro? | Entende janeiro de 2026, avisa que não há dados e lista os meses disponíveis |
| Faz um Pix para o fornecedor | Explica que só consulta e mostra as sugestões |

Ao terminar, diga o que funciona, o que foi testado e o que falta para a Etapa 2 (backend com as chaves só no servidor). Não comece a Etapa 2.

## Dados

Todas as transações são da conta `corrente`.

`contas.json`

```json
[
  {"account_id": "corrente", "name": "Conta do negócio", "type": "depository", "balances": {"current": 5393.50, "available": 5323.50, "iso_currency_code": "USD"}},
  {"account_id": "reserva", "name": "Reserva", "type": "depository", "balances": {"current": 800.00, "available": 800.00, "iso_currency_code": "USD"}},
  {"account_id": "cartao", "name": "Cartão do negócio", "type": "credit", "balances": {"current": 320.00, "available": 1680.00, "iso_currency_code": "USD"}}
]
```

`transacoes.json`

```json
[
  {"transaction_id": "ficticia-001", "date": "2026-10-02", "name": "Encomendas da semana", "amount": -1200.0, "iso_currency_code": "USD", "pending": false, "personal_finance_category": {"primary": "INCOME"}},
  {"transaction_id": "ficticia-002", "date": "2026-10-05", "name": "Aluguel da cozinha", "amount": 400.0, "iso_currency_code": "USD", "pending": false, "personal_finance_category": {"primary": "RENT_AND_UTILITIES"}},
  {"transaction_id": "ficticia-003", "date": "2026-10-08", "name": "Ingredientes", "amount": 310.25, "iso_currency_code": "USD", "pending": false, "personal_finance_category": {"primary": "GENERAL_MERCHANDISE"}},
  {"transaction_id": "ficticia-004", "date": "2026-10-14", "name": "Entregas por aplicativo", "amount": 45.9, "iso_currency_code": "USD", "pending": false, "personal_finance_category": {"primary": "TRANSPORTATION"}},
  {"transaction_id": "ficticia-005", "date": "2026-10-16", "name": "Encomenda de festa", "amount": -850.5, "iso_currency_code": "USD", "pending": false, "personal_finance_category": {"primary": "INCOME"}},
  {"transaction_id": "ficticia-006", "date": "2026-10-20", "name": "Guia mensal do MEI", "amount": 15.1, "iso_currency_code": "USD", "pending": false, "personal_finance_category": {"primary": "GOVERNMENT_AND_NON_PROFIT"}},
  {"transaction_id": "ficticia-007", "date": "2026-10-30", "name": "Tarifa da conta", "amount": 5.0, "iso_currency_code": "USD", "pending": false, "personal_finance_category": {"primary": "BANK_FEES"}},
  {"transaction_id": "ficticia-008", "date": "2026-11-03", "name": "Encomendas da semana", "amount": -1350.0, "iso_currency_code": "USD", "pending": false, "personal_finance_category": {"primary": "INCOME"}},
  {"transaction_id": "ficticia-009", "date": "2026-11-05", "name": "Aluguel da cozinha", "amount": 400.0, "iso_currency_code": "USD", "pending": false, "personal_finance_category": {"primary": "RENT_AND_UTILITIES"}},
  {"transaction_id": "ficticia-010", "date": "2026-11-09", "name": "Ingredientes", "amount": 365.4, "iso_currency_code": "USD", "pending": false, "personal_finance_category": {"primary": "GENERAL_MERCHANDISE"}},
  {"transaction_id": "ficticia-011", "date": "2026-11-11", "name": "Estorno de ingredientes", "amount": -25.4, "iso_currency_code": "USD", "pending": false, "personal_finance_category": {"primary": "GENERAL_MERCHANDISE"}},
  {"transaction_id": "ficticia-012", "date": "2026-11-13", "name": "Entregas por aplicativo", "amount": 52.3, "iso_currency_code": "USD", "pending": false, "personal_finance_category": {"primary": "TRANSPORTATION"}},
  {"transaction_id": "ficticia-013", "date": "2026-11-17", "name": "Embalagens", "amount": 80.0, "iso_currency_code": "USD", "pending": false, "personal_finance_category": {"primary": "GENERAL_MERCHANDISE"}},
  {"transaction_id": "ficticia-014", "date": "2026-11-19", "name": "Encomenda de festa", "amount": -990.75, "iso_currency_code": "USD", "pending": false, "personal_finance_category": {"primary": "INCOME"}},
  {"transaction_id": "ficticia-015", "date": "2026-11-20", "name": "Guia mensal do MEI", "amount": 15.1, "iso_currency_code": "USD", "pending": false, "personal_finance_category": {"primary": "GOVERNMENT_AND_NON_PROFIT"}},
  {"transaction_id": "ficticia-016", "date": "2026-11-24", "name": "Anúncio em rede social", "amount": 60.0, "iso_currency_code": "USD", "pending": false, "personal_finance_category": {"primary": "GENERAL_SERVICES"}},
  {"transaction_id": "ficticia-017", "date": "2026-11-30", "name": "Tarifa da conta", "amount": 5.0, "iso_currency_code": "USD", "pending": false, "personal_finance_category": {"primary": "BANK_FEES"}},
  {"transaction_id": "ficticia-018", "date": "2026-12-02", "name": "Encomendas da semana", "amount": -1900.0, "iso_currency_code": "USD", "pending": false, "personal_finance_category": {"primary": "INCOME"}},
  {"transaction_id": "ficticia-019", "date": "2026-12-04", "name": "Aluguel da cozinha", "amount": 400.0, "iso_currency_code": "USD", "pending": false, "personal_finance_category": {"primary": "RENT_AND_UTILITIES"}},
  {"transaction_id": "ficticia-020", "date": "2026-12-07", "name": "Ingredientes", "amount": 520.8, "iso_currency_code": "USD", "pending": false, "personal_finance_category": {"primary": "GENERAL_MERCHANDISE"}},
  {"transaction_id": "ficticia-021", "date": "2026-12-10", "name": "Anúncio em rede social", "amount": 90.0, "iso_currency_code": "USD", "pending": false, "personal_finance_category": {"primary": "GENERAL_SERVICES"}},
  {"transaction_id": "ficticia-022", "date": "2026-12-15", "name": "Entregas por aplicativo", "amount": 88.45, "iso_currency_code": "USD", "pending": false, "personal_finance_category": {"primary": "TRANSPORTATION"}},
  {"transaction_id": "ficticia-023", "date": "2026-12-18", "name": "Encomendas de Natal", "amount": -1450.25, "iso_currency_code": "USD", "pending": false, "personal_finance_category": {"primary": "INCOME"}},
  {"transaction_id": "ficticia-024", "date": "2026-12-21", "name": "Guia mensal do MEI", "amount": 15.1, "iso_currency_code": "USD", "pending": false, "personal_finance_category": {"primary": "GOVERNMENT_AND_NON_PROFIT"}},
  {"transaction_id": "ficticia-025", "date": "2026-12-23", "name": "Tarifa da conta", "amount": 5.0, "iso_currency_code": "USD", "pending": false, "personal_finance_category": {"primary": "BANK_FEES"}},
  {"transaction_id": "ficticia-026", "date": "2026-12-27", "name": "Embalagens", "amount": 70.0, "iso_currency_code": "USD", "pending": true, "personal_finance_category": {"primary": "GENERAL_MERCHANDISE"}}
]
```
