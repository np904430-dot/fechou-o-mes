"""Cotação do dólar na API aberta do Banco Central (não pede chave)."""

import json
from decimal import ROUND_HALF_UP, Decimal
from urllib.request import urlopen

# Série 1 do SGS: dólar comercial, venda, cotação diária.
URL = "https://api.bcb.gov.br/dados/serie/bcdata.sgs.1/dados/ultimos/1?formato=json"


def buscar_cotacao() -> tuple[Decimal, str]:
    """Devolve a última cotação publicada e a data dela."""
    try:
        with urlopen(URL, timeout=15) as resposta:
            ultima = json.load(resposta)[-1]
        return Decimal(ultima["valor"]), ultima["data"]
    except (OSError, ValueError, LookupError, ArithmeticError) as erro:
        raise RuntimeError(
            "O Banco Central não respondeu agora. Não estime a cotação: tente de novo depois."
        ) from erro


def converter(valor_em_dolar: Decimal, cotacao: Decimal) -> Decimal:
    return (valor_em_dolar * cotacao).quantize(Decimal("0.01"), ROUND_HALF_UP)
