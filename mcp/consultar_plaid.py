"""Lê o banco de teste da Plaid e salva as tabelas em evidencias/plaid.md.

O servidor MCP da Plaid cria a conexão de teste; a API devolve os dados.
As chaves e o token nunca são impressos nem gravados.
"""

import asyncio
import json
import os
import re
import sys
import time
from collections import defaultdict
from datetime import date, timedelta
from decimal import Decimal
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import Request, urlopen

from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client

RAIZ = Path(__file__).parent
URL = "https://sandbox.plaid.com"
CHAVES = ("PLAID_CLIENT_ID", "PLAID_SECRET")


class ErroPlaid(Exception):
    """Guarda só o código do erro, sem o conteúdo da resposta."""


async def pedir_token() -> str:
    """Usa o MCP da Plaid, com a mesma configuração do .mcp.json."""
    config = json.loads((RAIZ / ".mcp.json").read_text(encoding="utf-8"))["mcpServers"]["plaid"]
    servidor = StdioServerParameters(
        command=config["command"], args=config["args"], env={c: os.environ[c] for c in CHAVES}
    )
    with open(os.devnull, "w") as descarte:
        async with stdio_client(servidor, errlog=descarte) as (leitura, escrita):
            async with ClientSession(leitura, escrita) as sessao:
                await sessao.initialize()
                resposta = await sessao.call_tool(
                    "get_sandbox_access_token", {"initial_products": "transactions"}
                )
    texto = " ".join(getattr(c, "text", "") for c in resposta.content)
    token = re.search(r"access-sandbox-[\w-]+", texto)
    if not token:
        codigo = re.search(r"\b(INVALID_[A-Z_]+|[A-Z]+_ERROR)\b", texto)
        raise ErroPlaid(codigo.group() if codigo else "o MCP não devolveu um token")
    return token.group()


def chamar(caminho: str, token: str, **dados) -> dict:
    corpo = {
        "client_id": os.environ["PLAID_CLIENT_ID"],
        "secret": os.environ["PLAID_SECRET"],
        "access_token": token,
        **dados,
    }
    pedido = Request(
        URL + caminho, json.dumps(corpo).encode(), {"Content-Type": "application/json"}
    )
    for tentativa in range(3):
        try:
            with urlopen(pedido, timeout=20) as resposta:
                return json.load(resposta, parse_float=Decimal)
        except HTTPError as erro:
            try:
                codigo = json.load(erro).get("error_code", "sem código")
            except ValueError:
                codigo = f"HTTP {erro.code}"
            if codigo != "PRODUCT_NOT_READY" or tentativa == 2:
                raise ErroPlaid(codigo) from None
            time.sleep(4)


def buscar_transacoes(token: str, inicio: date, fim: date) -> list[dict]:
    transacoes: list[dict] = []
    while True:
        pagina = chamar(
            "/transactions/get",
            token,
            start_date=str(inicio),
            end_date=str(fim),
            options={"count": 100, "offset": len(transacoes)},
        )
        transacoes += pagina["transactions"]
        if len(transacoes) >= pagina["total_transactions"]:
            return transacoes
        if not pagina["transactions"]:
            raise ErroPlaid("a lista de transações veio incompleta")


def esperar_historico(token: str, inicio: date, fim: date) -> tuple[list[dict], bool]:
    """Logo após criar a conexão, a Plaid entrega só cerca de 30 dias.

    Repete a leitura até chegar o histórico mais antigo, por no máximo 50 segundos.
    """
    limite = time.monotonic() + 50
    while True:
        transacoes = buscar_transacoes(token, inicio, fim)
        antiga = min((date.fromisoformat(t["date"]) for t in transacoes), default=fim)
        if antiga <= inicio + timedelta(days=30):
            return transacoes, True
        if time.monotonic() > limite:
            return transacoes, False
        time.sleep(5)


def dinheiro(valor) -> str:
    if valor is None:
        return "Não informado"
    return f"{Decimal(valor):,.2f}".replace(",", "x").replace(".", ",").replace("x", ".")


def tabela(titulos: list[str], linhas: list[list]) -> str:
    todas = [titulos, ["---"] * len(titulos), *linhas]
    return "\n".join("| " + " | ".join(str(c).replace("|", "/") for c in x) + " |" for x in todas)


def nome_da_loja(transacao: dict) -> str:
    return transacao.get("merchant_name") or transacao["name"]


def montar_relatorio(contas: list[dict], transacoes: list[dict], inicio: date, fim: date) -> str:
    nomes = {c["account_id"]: c["name"] for c in contas}
    papel = {"credit": "Dívida", "loan": "Dívida"}
    confirmadas = [t for t in transacoes if not t["pending"]]
    # Na Plaid, valor positivo é saída e negativo é entrada.
    saidas = [t for t in confirmadas if t["amount"] > 0]
    entradas = [t for t in confirmadas if t["amount"] < 0]

    por_categoria, por_loja = defaultdict(list), defaultdict(list)
    for t in saidas:
        categoria = (t.get("personal_finance_category") or {}).get("primary", "SEM_CATEGORIA")
        por_categoria[categoria].append(t["amount"])
        por_loja[nome_da_loja(t)].append(t["amount"])
    categorias = sorted(por_categoria.items(), key=lambda x: sum(x[1]), reverse=True)

    partes = [
        "# Consulta ao banco de teste da Plaid",
        f"**Dados fictícios da Plaid Sandbox**, em dólar. Período: {inicio} a {fim}. "
        f"Consulta feita em {date.today()}.",
        f"{len(contas)} contas e {len(transacoes)} transações, das quais "
        f"{len(transacoes) - len(confirmadas)} pendentes, que ficam fora dos totais. "
        "Endpoints: `/accounts/get` e `/transactions/get`.",
        "## Contas e saldos",
        tabela(
            ["Conta", "Tipo", "O saldo é", "Saldo", "Disponível", "Moeda"],
            [
                [
                    c["name"],
                    c["subtype"] or c["type"],
                    papel.get(c["type"], "Dinheiro ou investimento"),
                    dinheiro(c["balances"]["current"]),
                    dinheiro(c["balances"]["available"]),
                    c["balances"]["iso_currency_code"],
                ]
                for c in contas
            ],
        ),
        "Em cartões e empréstimos, o saldo é dívida, e o disponível pode ser limite de crédito.",
        "## Cinco transações mais recentes",
        tabela(
            ["Data", "Descrição", "Conta", "Movimento", "Valor", "Situação"],
            [
                [
                    t["date"],
                    t["name"],
                    nomes.get(t["account_id"], "Não informado"),
                    "Saiu" if t["amount"] > 0 else "Entrou",
                    dinheiro(abs(t["amount"])),
                    "Pendente" if t["pending"] else "Confirmada",
                ]
                for t in sorted(transacoes, key=lambda t: t["date"], reverse=True)[:5]
            ],
        ),
        "## Totais confirmados",
        f"Entrou US$ {dinheiro(-sum(t['amount'] for t in entradas))} e "
        f"saiu US$ {dinheiro(sum(t['amount'] for t in saidas))}. "
        "As saídas incluem transferências e pagamentos de dívida, que não são consumo.",
        "## Saídas por categoria",
        tabela(
            ["Categoria da Plaid", "Transações", "Total"],
            [[nome, len(v), dinheiro(sum(v))] for nome, v in categorias],
        ),
    ]
    if saidas:
        consumo = [c for c in categorias if c[0] not in ("TRANSFER_OUT", "LOAN_PAYMENTS")]
        loja, valores = max(por_loja.items(), key=lambda x: (len(x[1]), sum(x[1])))
        padroes = [
            f"A maior saída é `{categorias[0][0]}`: {len(categorias[0][1])} transações, "
            f"US$ {dinheiro(sum(categorias[0][1]))}.",
        ]
        if consumo:
            nome, v = max(consumo, key=lambda x: (len(x[1]), sum(x[1])))
            padroes.append(
                f"Tirando transferências e dívidas, `{nome}` é a categoria mais frequente: "
                f"{len(v)} transações, US$ {dinheiro(sum(v))}."
            )
        if len(valores) > 1:
            padroes.append(
                f"`{loja}` é o nome que mais se repete: {len(valores)} transações, "
                f"US$ {dinheiro(sum(valores))}. Repetir não prova que seja assinatura."
            )
        partes += ["## Padrões de gasto", "\n".join(f"{i}. {p}" for i, p in enumerate(padroes, 1))]
    return "\n\n".join(partes) + "\n"


def main() -> None:
    faltando = [c for c in CHAVES if not os.environ.get(c)]
    if faltando:
        sys.exit("Faltam as variáveis: " + ", ".join(faltando))
    fim = date.today()
    inicio = fim - timedelta(days=89)  # 90 dias, contando hoje
    try:
        token = asyncio.run(pedir_token())
        contas = chamar("/accounts/get", token)["accounts"]
        transacoes, completo = esperar_historico(token, inicio, fim)
    except* ErroPlaid as grupo:
        erro = grupo
        while isinstance(erro, BaseExceptionGroup):
            erro = erro.exceptions[0]
        sys.exit(f"A Plaid recusou ou falhou: {erro}")
    relatorio = montar_relatorio(contas, transacoes, inicio, fim)
    if not completo:
        relatorio += "\n**Atenção:** o histórico mais antigo ainda não tinha chegado. Rode de novo.\n"
    destino = RAIZ.parent / "evidencias" / "plaid.md"
    destino.parent.mkdir(exist_ok=True)
    destino.write_text(relatorio, encoding="utf-8", newline="\n")
    print(relatorio)


if __name__ == "__main__":
    main()
