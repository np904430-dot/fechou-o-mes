"""Servidor MCP do caixa de um MEI fictício. As ferramentas só consultam."""

from datetime import date
from decimal import Decimal

from mcp.server.fastmcp import FastMCP
from mcp.types import ToolAnnotations

import caixa
import cotacao

AVISO = "Dados fictícios, criados para este projeto e guardados em arquivo local, em dólar."

mcp = FastMCP(
    "caixa-mei",
    instructions=(
        "Consulta o caixa de um MEI fictício. Use só os números que as ferramentas "
        "devolverem, avise que os dados são fictícios e nunca invente valor ou cotação."
    ),
)


@mcp.tool(annotations=ToolAnnotations(readOnlyHint=True, openWorldHint=False))
def gastos_por_categoria(data_inicial: date, data_final: date) -> dict:
    """Mostra para onde foi o dinheiro: soma os gastos de cada categoria no período.

    As datas usam o formato AAAA-MM-DD e as duas entram na conta.
    Estornos já vêm descontados e transações pendentes ficam de fora.
    """
    gastos = caixa.gastos_no_periodo(data_inicial, data_final)
    return {
        "periodo": f"{data_inicial} a {data_final}",
        "moeda": "USD",
        "gastos": {nome: float(valor) for nome, valor in gastos.items()},
        "total": float(sum(gastos.values(), Decimal(0))),
        "aviso": AVISO,
    }


@mcp.tool(annotations=ToolAnnotations(readOnlyHint=True, openWorldHint=False))
def resumo_do_mes(mes: str) -> dict:
    """Mostra quanto entrou, quanto saiu e quanto sobrou em um mês (formato AAAA-MM).

    A sobra é só do mês pedido: não é o saldo da conta.
    """
    valores = caixa.resumo(mes)
    return {
        "mes": mes,
        "moeda": "USD",
        **{nome: float(valor) for nome, valor in valores.items()},
        "aviso": AVISO,
    }


@mcp.tool(annotations=ToolAnnotations(readOnlyHint=True, openWorldHint=True))
def converter_para_reais(valor_em_dolar: float) -> dict:
    """Converte dólar em real pela última cotação de venda do Banco Central.

    Sempre informe ao usuário a cotação e a data usadas.
    """
    taxa, dia = cotacao.buscar_cotacao()
    return {
        "valor_em_dolar": valor_em_dolar,
        "valor_em_reais": float(cotacao.converter(Decimal(str(valor_em_dolar)), taxa)),
        "cotacao": float(taxa),
        "data_da_cotacao": dia,
        "fonte": "Banco Central do Brasil, série 1 do SGS (dólar, venda)",
    }


if __name__ == "__main__":
    mcp.run()
