# Fechou o Mês

Um assistente financeiro em português para quem tem um pequeno negócio. A pessoa pergunta "quanto sobrou este mês?" e recebe o número, a conta feita e de onde ele veio.

Projeto final do bootcamp Bradesco Agentes de IA do Zero à Prática, da DIO: "Levando o Banco para Onde o Cliente Já Está: Um Agente Financeiro com MCP".

> **Todos os dados são fictícios.** O projeto só consulta: nenhuma parte move dinheiro nem acessa conta real.

**App no ar:** <https://fechou-o-mes.lovable.app>

**Situação em 29/12/2026:** os servidores MCP, a consulta ao banco de teste e o chat funcionam. As 11 perguntas de aceite foram conferidas no endereço público.

## Onde o cliente já está

A cliente é a dona de um ateliê de doces, registrada como MEI. Ela decide se compra embalagem ou paga um anúncio enquanto cuida das encomendas, e não com o aplicativo do banco aberto. Por isso o assistente foi pensado para o app em que ela já toca o negócio. Nesta etapa, ele é uma página própria.

O assistente responde sobre:

- quanto entrou, saiu e sobrou no período;
- para onde foi o dinheiro, por categoria;
- saldos, separando dinheiro, dívida do cartão e limite de crédito;
- as últimas transações;
- os valores em reais, com a cotação declarada.

## De onde vem cada dado

| Parte | O que faz | Fonte |
|---|---|---|
| Chat no Lovable | Responde às perguntas da cliente | Dados fictícios guardados no próprio app, iguais aos de `mcp/dados/` |
| MCP próprio, `caixa-mei` | Faz as mesmas contas dentro da IA | `mcp/dados/transacoes.json` e API aberta do Banco Central |
| MCP da Plaid | Cria a conexão com um banco de teste | Plaid Sandbox |
| MCP da Pluggy | Explica a integração com bancos brasileiros | Documentação da Pluggy |

**O chat não chama os servidores MCP.** Eles rodam no computador, e o chat usa uma cópia dos mesmos dados fictícios do ateliê. Ligar os dois pede um backend com as chaves no servidor, que é a Etapa 2.

## A melhoria escolhida

Além de conectar os dois servidores prontos, este projeto tem um **servidor MCP próprio, em Python**. Ele cobre duas ideias do desafio: gasto por categoria e valores em reais com a conversão declarada.

| Ferramenta | Responde |
|---|---|
| `resumo_do_mes` | Quanto entrou, saiu e sobrou no mês? |
| `gastos_por_categoria` | Para onde foi o dinheiro no período? |
| `converter_para_reais` | Quanto isso dá em reais, pela última cotação do Banco Central? |

### O caminho de uma resposta

1. A pessoa pergunta "quanto sobrou em dezembro?".
2. A IA escolhe `resumo_do_mes` e envia `2026-12`.
3. `server.py` recebe o pedido e chama `caixa.py`.
4. `caixa.py` lê as transações, soma e devolve entradas, saídas e sobra.
5. A IA escreve a resposta com esses números.

### Decisões

- Os dados imitam o formato da Plaid: valor **positivo é saída**, negativo é entrada, e a moeda é o dólar.
- Transações pendentes ficam de fora, e estornos descontam da categoria.
- Mês sem dados devolve um erro com os meses disponíveis, para a IA não responder "zero".
- Se o Banco Central não responder, a ferramenta avisa e não estima a cotação.
- O servidor usa a cotação mais recente. O chat usa uma cotação fixa, de 24/12/2026, e diz isso na resposta.

## Como rodar no Windows

### O servidor MCP

Precisa do [uv](https://docs.astral.sh/uv/) e do Claude Code. Tudo o que é Python fica na pasta `mcp`:

```powershell
cd mcp
uv venv --python 3.12 .venv
uv pip install --python .venv\Scripts\python.exe -r requirements.txt
.venv\Scripts\python.exe -m pytest
```

Antes do primeiro uso, baixe o servidor da Plaid. Sem isso, ele pode passar do limite de 30 segundos do Claude Code e aparecer como falha:

```powershell
uvx --python 3.12 --with plaid-python==46.0.0 mcp-server-plaid==0.1.1 --help
```

Abra o Claude Code na pasta `mcp` e aprove os três servidores, que já estão em `.mcp.json`. Digite `/mcp` para conferir.

### O chat

Precisa do [Node.js](https://nodejs.org). A primeira instalação pode levar alguns minutos. Na pasta principal:

```powershell
npm install
npm run test
npm run dev
```

## Organização

| Pasta | O que tem |
|---|---|
| `src/` | O chat, gerado pelo Lovable |
| `mcp/` | O servidor MCP próprio, a consulta à Plaid e os testes |
| `docs/` | O pedido feito ao Lovable e os ajustes |
| `evidencias/` | Os prints e a consulta à Plaid |

## Como configurar os servidores MCP

### Pluggy

| Campo | Valor |
|---|---|
| Tipo | HTTP (Streamable HTTP) |
| Endereço | `https://mcp.pluggy.ai/mcp` |
| Chave | Não precisa para consultar a documentação |

Para conferir, pergunte: "Use a Pluggy e explique o que é um Item, com as fontes".

O que a documentação respondeu em 27/12/2026:

- **Item** é a conexão de uma pessoa com uma instituição financeira. As contas e as transações vêm dele ([fonte](https://docs.pluggy.ai/pt/docs/connections/item)).
- Para listar transações, o endpoint atual é `GET /v2/transactions`, com `accountId` obrigatório. O antigo, `GET /transactions`, está descontinuado.
- O sinal do valor muda entre os serviços. Na Plaid, positivo é saída. Na Pluggy, depende do tipo de conta, e o campo `type` diz se é `DEBIT` (saída) ou `CREDIT` (entrada) ([fonte](https://docs.pluggy.ai/pt/docs/products/transactions)).

O servidor também tem ferramentas que criam, alteram e apagam dados em contas da Pluggy. Este projeto não usa nenhuma delas.

### Plaid

A Plaid é só um laboratório: não representa o Open Finance brasileiro.

| Campo | Valor |
|---|---|
| Tipo | STDIO (roda no computador) |
| Comando | `uvx` |
| Argumentos | `--python 3.12 --with plaid-python==46.0.0 mcp-server-plaid==0.1.1` |
| Variáveis | `PLAID_CLIENT_ID` e `PLAID_SECRET` |

O `.mcp.json` só cita os **nomes** das variáveis. Os valores ficam no Windows de quem usa e nunca entram no repositório.

#### Guardar as chaves

1. Crie a conta em <https://dashboard.plaid.com> e abra **Developers > Keys**.
2. Use o **Client ID** e o **secret de Sandbox**. Não use o de Production.
3. Abra o PowerShell pelo menu Iniciar e rode o arquivo abaixo na pasta `mcp`. Ele pergunta as duas chaves, e o que você cola aparece como asteriscos.

```powershell
powershell -ExecutionPolicy Bypass -File .\guardar_chaves.ps1
```

4. Feche e abra de novo o programa em que você usa o Claude Code, para ele enxergar as variáveis.

#### Ler o banco de teste

```powershell
.venv\Scripts\python.exe consultar_plaid.py
```

O MCP da Plaid cria a conexão de teste e devolve um token. Com ele, o script lê `/accounts/get` e `/transactions/get` e salva as tabelas em [evidencias/plaid.md](evidencias/plaid.md), sem chave nem token. Em 27/12/2026 vieram 14 contas e 48 transações.

Logo após criar a conexão, a Plaid entrega só o último mês. O script espera o histórico completo antes de fazer as contas.

#### Erro conhecido

Sem fixar a versão, o servidor não liga e mostra `No module named 'plaid.api'`. Nos testes de 27/12/2026, as versões 48.0.0, 48.2.0 e 49.0.0 da biblioteca `plaid-python` falharam, e a 46.0.0 funcionou. Por isso ela está fixada.

## O que foi pedido ao Lovable

- [docs/ESPECIFICACAO-LOVABLE.md](docs/ESPECIFICACAO-LOVABLE.md): o pedido completo, com os dados e os resultados esperados.
- [docs/AJUSTES-LOVABLE.md](docs/AJUSTES-LOVABLE.md): as dúvidas do Lovable e o que mudou depois.

## Evidências

Os prints são de 27 e 29/12/2026 e mostram dados fictícios.

**Os servidores MCP conectados no Claude Code**

![Lista de servidores com caixa-mei, plaid e pluggy-docs conectados](evidencias/01-mcp-conectados.png)

**A Pluggy explica o que é um Item**

![Resposta sobre o Item da Pluggy, com as fontes](evidencias/02-pluggy-item.png)

**Contas e transações do banco de teste da Plaid**

![Tabelas com 14 contas e as cinco transações mais recentes da Plaid Sandbox](evidencias/03-plaid-tabelas.png)

**Três padrões de gasto**

![Explicação de três padrões de gasto da Plaid Sandbox](evidencias/04-plaid-padroes.png)

**O servidor próprio responde em dólar e em reais**

![Sobra de dezembro: 2.230,90 dólares ou 12.666,83 reais](evidencias/05-mcp-proprio.png)

**Os testes automáticos**

![17 testes aprovados](evidencias/06-testes.png)

**O chat responde quanto sobrou e mostra a conta**

![Chat: entrou 3.350,25, saiu 1.119,35 e sobrou 2.230,90 dólares em dezembro](evidencias/07-chat-sobrou.png)

**Para onde foi o dinheiro**

![Chat: gastos de dezembro por categoria, em tabela e gráfico de barras](evidencias/08-chat-categorias.png)

**Em reais, com a cotação declarada**

![Chat: sobra de 12.666,83 reais, com a cotação de 24/12/2026](evidencias/09-chat-reais.png)

**Sem dados, ele avisa em vez de responder zero**

![Chat: aviso de que não há dados de janeiro de 2026](evidencias/10-chat-sem-dados.png)

**No celular**

![Chat em tela estreita, com os saldos em cartões](evidencias/11-chat-celular.png)

- As tabelas completas estão em [evidencias/plaid.md](evidencias/plaid.md).
- O chat tem 13 testes próprios, com `npm run test`.
- Os testes do MCP comparam os totais com somas feitas fora do código e conversam de verdade com o servidor `caixa-mei`.

## Limites

- O chat reconhece perguntas por regras escritas no código. Ele não usa um modelo de IA.
- Os testes automáticos não cobrem a consulta à Plaid, que precisa de chaves.
- Um sistema de verdade exigiria consentimento do cliente, login e chaves guardadas no servidor.

Feito com ajuda de IA: Claude Code no código e Lovable no chat.
