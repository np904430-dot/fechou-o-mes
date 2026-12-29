"""Contas do caixa. Aqui não tem nada de MCP: só leitura e soma."""

import json
from datetime import date
from decimal import Decimal
from pathlib import Path

ARQUIVO = Path(__file__).parent / "dados" / "transacoes.json"

CATEGORIAS = {
    "RENT_AND_UTILITIES": "Aluguel e contas",
    "GENERAL_MERCHANDISE": "Materiais e compras",
    "GENERAL_SERVICES": "Serviços e anúncios",
    "TRANSPORTATION": "Entregas e transporte",
    "GOVERNMENT_AND_NON_PROFIT": "Impostos",
    "BANK_FEES": "Tarifas do banco",
}


def carregar_transacoes() -> list[dict]:
    """Lê as transações já confirmadas (as pendentes ficam de fora)."""
    # parse_float=Decimal evita erro de centavos nas somas.
    transacoes = json.loads(ARQUIVO.read_text(encoding="utf-8"), parse_float=Decimal)
    return [t for t in transacoes if not t["pending"]]


def somar_gastos(transacoes: list[dict]) -> dict[str, Decimal]:
    """Soma os gastos por categoria. Na Plaid, valor positivo é saída."""
    totais: dict[str, Decimal] = {}
    for t in transacoes:
        categoria = t["personal_finance_category"]["primary"]
        if categoria == "INCOME":
            continue
        nome = CATEGORIAS.get(categoria, "Outros")
        # Um estorno vem negativo, então ele desconta sozinho da categoria.
        totais[nome] = totais.get(nome, Decimal(0)) + t["amount"]
    return dict(sorted(totais.items(), key=lambda item: item[1], reverse=True))


def gastos_no_periodo(inicio: date, fim: date) -> dict[str, Decimal]:
    if inicio > fim:
        raise ValueError("A data inicial precisa vir antes da data final.")
    escolhidas = [
        t for t in carregar_transacoes() if inicio <= date.fromisoformat(t["date"]) <= fim
    ]
    if not escolhidas:
        raise ValueError(f"Não há transações entre {inicio} e {fim}. {meses_disponiveis()}")
    return somar_gastos(escolhidas)


def resumo(mes: str) -> dict[str, Decimal]:
    escolhidas = [t for t in carregar_transacoes() if t["date"][:7] == mes]
    if not escolhidas:
        raise ValueError(f"Não há transações em '{mes}'. {meses_disponiveis()}")
    entradas = -sum(
        t["amount"]
        for t in escolhidas
        if t["personal_finance_category"]["primary"] == "INCOME"
    )
    saidas = sum(somar_gastos(escolhidas).values(), Decimal(0))
    return {"entradas": entradas, "saidas": saidas, "sobra": entradas - saidas}


def meses_disponiveis() -> str:
    meses = sorted({t["date"][:7] for t in carregar_transacoes()})
    return "Meses com dados: " + ", ".join(meses) + "."
