"""Liga o servidor de verdade e conversa com ele como o Claude faria."""

import asyncio
import sys
from pathlib import Path

from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client

SERVIDOR = Path(__file__).parent.parent / "server.py"


def test_servidor_pelo_protocolo():
    async def conversar():
        parametros = StdioServerParameters(command=sys.executable, args=[str(SERVIDOR)])
        async with stdio_client(parametros) as (leitura, escrita):
            async with ClientSession(leitura, escrita) as sessao:
                await sessao.initialize()
                ferramentas = (await sessao.list_tools()).tools
                certo = await sessao.call_tool("resumo_do_mes", {"mes": "2026-12"})
                gastos = await sessao.call_tool(
                    "gastos_por_categoria",
                    {"data_inicial": "2026-11-01", "data_final": "2026-11-30"},
                )
                errado = await sessao.call_tool("resumo_do_mes", {"mes": "2025-01"})
                return ferramentas, certo, gastos, errado

    ferramentas, certo, gastos, errado = asyncio.run(conversar())
    assert {f.name for f in ferramentas} == {
        "gastos_por_categoria",
        "resumo_do_mes",
        "converter_para_reais",
    }
    assert all(f.annotations.readOnlyHint for f in ferramentas)
    assert '"sobra": 2230.9' in certo.content[0].text
    assert '"total": 952.4' in gastos.content[0].text
    assert errado.isError and "Meses com dados" in errado.content[0].text
