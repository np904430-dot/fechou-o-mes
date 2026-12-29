"""Os valores esperados foram somados à mão, fora do código."""

from datetime import date
from decimal import Decimal as D

import pytest

import caixa
import cotacao


@pytest.mark.parametrize(
    "mes, entradas, saidas, sobra",
    [
        ("2026-10", "2050.50", "776.25", "1274.25"),
        ("2026-11", "2340.75", "952.40", "1388.35"),
        ("2026-12", "3350.25", "1119.35", "2230.90"),  # sem a pendente de 70,00
    ],
)
def test_resumo(mes, entradas, saidas, sobra):
    assert caixa.resumo(mes) == {"entradas": D(entradas), "saidas": D(saidas), "sobra": D(sobra)}


def test_estorno_desconta_da_categoria():
    gastos = caixa.gastos_no_periodo(date(2026, 11, 1), date(2026, 11, 30))
    assert gastos["Materiais e compras"] == D("420.00")


def test_as_duas_datas_entram_na_conta():
    gastos = caixa.gastos_no_periodo(date(2026, 10, 5), date(2026, 10, 8))
    assert gastos == {"Aluguel e contas": D("400.00"), "Materiais e compras": D("310.25")}


@pytest.mark.parametrize("mes", ["2025-01", "outubro", ""])
def test_mes_sem_dados_avisa_em_vez_de_devolver_zero(mes):
    with pytest.raises(ValueError, match="Meses com dados: 2026-10, 2026-11, 2026-12"):
        caixa.resumo(mes)


def test_datas_invertidas():
    with pytest.raises(ValueError, match="antes"):
        caixa.gastos_no_periodo(date(2026, 12, 1), date(2026, 10, 1))


def test_conversao_arredonda_centavos():
    assert cotacao.converter(D("10.01"), D("5.6779")) == D("56.84")


def test_banco_central_fora_do_ar(monkeypatch):
    def falhar(*args, **kwargs):
        raise OSError("sem internet")

    monkeypatch.setattr(cotacao, "urlopen", falhar)
    with pytest.raises(RuntimeError, match="Não estime"):
        cotacao.buscar_cotacao()
