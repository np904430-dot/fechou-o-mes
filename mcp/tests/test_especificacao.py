"""Confere se os números prometidos ao Lovable batem com os dados."""

import json
import re
from datetime import date
from decimal import Decimal as D
from pathlib import Path

import caixa
import cotacao

RAIZ = Path(__file__).parent.parent
TEXTO = (RAIZ.parent / "docs" / "ESPECIFICACAO-LOVABLE.md").read_text(encoding="utf-8")


def br(valor):
    return f"{valor:,.2f}".replace(",", "x").replace(".", ",").replace("x", ".")


def ler(nome):
    return json.loads((RAIZ / "dados" / nome).read_text(encoding="utf-8"), parse_float=D)


def test_dados_colados_sao_os_mesmos_dos_arquivos():
    blocos = re.findall(r"```json\n(.*?)```", TEXTO, re.S)
    colados = [json.loads(b, parse_float=D) for b in blocos]
    assert colados == [ler("contas.json"), ler("transacoes.json")]


def test_resumos_e_conversao():
    for mes in ("2026-10", "2026-11", "2026-12"):
        r = caixa.resumo(mes)
        frase = f"Entrou US$ {br(r['entradas'])}, saiu US$ {br(r['saidas'])}, sobrou US$ {br(r['sobra'])}"
        assert frase in TEXTO
    assert f"R$ {br(cotacao.converter(r['sobra'], D('5.6779')))}" in TEXTO


def test_categorias_de_dezembro():
    linha = next(x for x in TEXTO.splitlines() if x.startswith("| Para onde foi o dinheiro"))
    gastos = caixa.gastos_no_periodo(date(2026, 12, 1), date(2026, 12, 31))
    assert re.findall(r"\d+,\d\d", linha) == [br(v) for v in gastos.values()]


def test_saldos():
    corrente, reserva, cartao = (c["balances"] for c in ler("contas.json"))
    pendente = sum(t["amount"] for t in ler("transacoes.json") if t["pending"])
    assert corrente["current"] - corrente["available"] == pendente
    assert f"disponível US$ {br(corrente['available'] + reserva['available'])}" in TEXTO
    em_reais = cotacao.converter(corrente["available"] + reserva["available"], D("5.6779"))
    assert f"Dinheiro disponível R$ {br(em_reais)}" in TEXTO
    assert f"cartão US$ {br(cartao['current'])}; crédito disponível US$ {br(cartao['available'])}" in TEXTO


def test_ultimos_30_dias():
    inicio, fim = date(2026, 11, 28), date(2026, 12, 27)
    assert (fim - inicio).days + 1 == 30
    saidas = sum(caixa.gastos_no_periodo(inicio, fim).values())
    entradas = -sum(
        t["amount"]
        for t in caixa.carregar_transacoes()
        if t["personal_finance_category"]["primary"] == "INCOME"
        and inicio <= date.fromisoformat(t["date"]) <= fim
    )
    assert f"Entrou US$ {br(entradas)}, saiu US$ {br(saidas)}, sobrou US$ {br(entradas - saidas)}" in TEXTO
