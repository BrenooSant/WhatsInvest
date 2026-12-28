"""Marcas dos eixos dos gráficos, calculadas aqui para a tela só desenhar."""

import math
from typing import Callable, List, Optional, Tuple, TypedDict


class Marca(TypedDict):
    valor: float
    rotulo: str


def _passo_redondo(intervalo: float, quantidade: int) -> float:
    bruto = intervalo / max(quantidade, 1)
    magnitude = 10 ** math.floor(math.log10(bruto))
    for fator in (1, 2, 2.5, 5, 10):
        if bruto <= fator * magnitude:
            return fator * magnitude
    return 10 * magnitude


def eixo(
    minimo: Optional[float],
    maximo: Optional[float],
    rotulo: Callable[[float], str],
    quantidade: int = 4,
    incluir_zero: bool = False,
) -> Tuple[List[Marca], List[float]]:
    """Devolve as marcas e o domínio [início, fim] do eixo, com valores redondos."""
    if minimo is None or maximo is None:
        return [], [0, 1]
    if incluir_zero:
        minimo, maximo = min(minimo, 0), max(maximo, 0)
    if minimo == maximo:
        minimo, maximo = minimo - 1, maximo + 1
    passo = _passo_redondo(maximo - minimo, quantidade)
    inicio = math.floor(minimo / passo) * passo
    fim = math.ceil(maximo / passo) * passo
    marcas: List[Marca] = []
    valor = inicio
    while valor <= fim + passo / 1000:
        valor_limpo = round(valor, 10)
        marcas.append({"valor": valor_limpo, "rotulo": rotulo(valor_limpo)})
        valor += passo
    return marcas, [inicio, fim]
