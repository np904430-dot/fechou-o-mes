# Consulta ao banco de teste da Plaid

**Dados fictícios da Plaid Sandbox**, em dólar. Período: 2026-09-29 a 2026-12-27. Consulta feita em 2026-12-27.

14 contas e 48 transações, das quais 0 pendentes, que ficam fora dos totais. Endpoints: `/accounts/get` e `/transactions/get`.

## Contas e saldos

| Conta | Tipo | O saldo é | Saldo | Disponível | Moeda |
| --- | --- | --- | --- | --- | --- |
| Plaid Checking | checking | Dinheiro ou investimento | 110,00 | 100,00 | USD |
| Plaid Saving | savings | Dinheiro ou investimento | 210,00 | 200,00 | USD |
| Plaid CD | cd | Dinheiro ou investimento | 1.000,00 | Não informado | USD |
| Plaid Credit Card | credit card | Dívida | 410,00 | Não informado | USD |
| Plaid Money Market | money market | Dinheiro ou investimento | 43.200,00 | 43.200,00 | USD |
| Plaid IRA | ira | Dinheiro ou investimento | 320,76 | Não informado | USD |
| Plaid 401k | 401k | Dinheiro ou investimento | 23.631,98 | Não informado | USD |
| Plaid Student Loan | student | Dívida | 65.262,00 | Não informado | USD |
| Plaid Mortgage | mortgage | Dívida | 56.302,06 | Não informado | USD |
| Plaid HSA | hsa | Dinheiro ou investimento | 6.009,00 | 6.009,00 | USD |
| Plaid Cash Management | cash management | Dinheiro ou investimento | 12.060,00 | 12.060,00 | USD |
| Plaid Auto Loan | auto | Dívida | 23.211,33 | Não informado | USD |
| Plaid Home Equity Line of Credit | home equity | Dívida | 13.500,50 | 47.647,50 | USD |
| Plaid Business Credit Card | credit card | Dívida | 5.020,00 | 4.980,00 | USD |

Em cartões e empréstimos, o saldo é dívida, e o disponível pode ser limite de crédito.

## Cinco transações mais recentes

| Data | Descrição | Conta | Movimento | Valor | Situação |
| --- | --- | --- | --- | --- | --- |
| 2026-12-25 | United Airlines | Plaid Credit Card | Saiu | 500,00 | Confirmada |
| 2026-12-23 | Uber 072515 SF**POOL** | Plaid Checking | Saiu | 6,33 | Confirmada |
| 2026-12-20 | Tectra Inc | Plaid Credit Card | Saiu | 500,00 | Confirmada |
| 2026-12-19 | AUTOMATIC PAYMENT - THANK | Plaid Credit Card | Saiu | 2.078,50 | Confirmada |
| 2026-12-19 | KFC | Plaid Credit Card | Saiu | 500,00 | Confirmada |

## Totais confirmados

Entrou US$ 1.512,66 e saiu US$ 33.448,38. As saídas incluem transferências e pagamentos de dívida, que não são consumo.

## Saídas por categoria

| Categoria da Plaid | Transações | Total |
| --- | --- | --- |
| TRANSFER_OUT | 6 | 20.550,00 |
| LOAN_PAYMENTS | 6 | 6.310,50 |
| FOOD_AND_DRINK | 9 | 1.548,99 |
| TRANSPORTATION | 9 | 1.535,19 |
| TRAVEL | 3 | 1.500,00 |
| RENT_AND_UTILITIES | 3 | 1.500,00 |
| GENERAL_MERCHANDISE | 3 | 268,20 |
| PERSONAL_CARE | 3 | 235,50 |

## Padrões de gasto

1. A maior saída é `TRANSFER_OUT`: 6 transações, US$ 20.550,00.
2. Tirando transferências e dívidas, `FOOD_AND_DRINK` é a categoria mais frequente: 9 transações, US$ 1.548,99.
3. `Uber` é o nome que mais se repete: 6 transações, US$ 35,19. Repetir não prova que seja assinatura.
