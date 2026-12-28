"""Indicadores calculados a partir dos demonstrativos da CVM.

Os nomes das contas seguem o plano padronizado da CVM. A busca é pela conta
exata porque procurar só por "lucro" acha antes linhas como "Participação nos
Lucros" e "Resultado Antes dos Tributos sobre o Lucro", que não são o lucro
líquido.
"""

from typing import Optional

import pandas as pd

LUCRO_LIQUIDO = r"^lucro.*per[ií]odo"
PATRIMONIO_LIQUIDO = r"^patrim[oô]nio l[ií]quido consolidado"


def _primeiro_valor(contas: pd.DataFrame, padrao: str) -> Optional[float]:
    linhas = contas[contas["DS_CONTA"].str.contains(padrao, case=False, na=False)]
    return None if linhas.empty else float(linhas["VL_CONTA"].iloc[0])


def lucro_liquido(dre: pd.DataFrame) -> Optional[float]:
    """Lucro ou prejuízo consolidado do período, depois dos impostos."""
    return _primeiro_valor(dre, LUCRO_LIQUIDO)


def patrimonio_liquido(bpp: pd.DataFrame) -> Optional[float]:
    """Patrimônio líquido consolidado, que fica no balanço do passivo (BPP)."""
    return _primeiro_valor(bpp, PATRIMONIO_LIQUIDO)


def calcular_roe(lucro: Optional[float], patrimonio: Optional[float]) -> Optional[float]:
    """Lucro líquido ÷ patrimônio líquido, em %.

    Com patrimônio zerado ou negativo o índice perde o sentido: um prejuízo
    sobre patrimônio negativo daria um ROE positivo. Nesses casos, devolve None.
    """
    if lucro is None or patrimonio is None or patrimonio <= 0:
        return None
    return round(lucro / patrimonio * 100, 2)


def calcular_margem_liquida(lucro: Optional[float], receita: Optional[float]) -> Optional[float]:
    """Lucro líquido ÷ receita, em %."""
    if lucro is None or not receita:
        return None
    return round(lucro / receita * 100, 2)
