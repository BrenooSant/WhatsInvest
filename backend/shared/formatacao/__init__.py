"""Todo texto que a tela exibe sai daqui: o front não formata nada.

Valores ausentes viram "—", o mesmo traço em todas as telas.
"""

from datetime import date, datetime, timezone
from typing import Literal, Optional, TypedDict, Union
from zoneinfo import ZoneInfo

VAZIO = "—"
FUSO = ZoneInfo("America/Sao_Paulo")

Tendencia = Literal["alta", "queda", "neutra"]


class Variacao(TypedDict):
    texto: str
    tendencia: Optional[Tendencia]


def _br(valor: float, casas: int = 2) -> str:
    """1234567.891 -> "1.234.567,89"."""
    texto = f"{valor:,.{casas}f}"
    return texto.replace(",", "§").replace(".", ",").replace("§", ".")


def _vazio(valor: Optional[float]) -> bool:
    return valor is None or valor != valor  # None ou NaN


def numero(valor: Optional[float], casas: int = 2) -> str:
    return VAZIO if _vazio(valor) else _br(valor, casas)


def moeda(valor: Optional[float], casas: int = 2) -> str:
    if _vazio(valor):
        return VAZIO
    return f"-R$ {_br(-valor, casas)}" if valor < 0 else f"R$ {_br(valor, casas)}"


def moeda_compacta(valor: Optional[float]) -> str:
    """562921659459 -> "R$ 562,92 bi"."""
    if _vazio(valor):
        return VAZIO
    sinal = "-" if valor < 0 else ""
    absoluto = abs(valor)
    for limite, sufixo in ((1e12, "tri"), (1e9, "bi"), (1e6, "mi"), (1e3, "mil")):
        if absoluto >= limite:
            return f"{sinal}R$ {_br(absoluto / limite)} {sufixo}"
    return moeda(valor)


def rotulo_de_eixo(valor: float) -> str:
    """Valor curto para marca de eixo: 150000 -> "150 mil", 2500000 -> "2,5 mi", 800 -> "800"."""
    absoluto = abs(valor)
    for limite, sufixo in ((1e12, "tri"), (1e9, "bi"), (1e6, "mi"), (1e3, "mil")):
        if absoluto >= limite:
            n = valor / limite
            return f"{numero(n, 0 if float(n).is_integer() else 1)} {sufixo}"
    return numero(valor, 0 if float(valor).is_integer() else 1)


def percentual(valor: Optional[float], sinal: bool = False) -> str:
    if _vazio(valor):
        return VAZIO
    prefixo = "+" if sinal and valor > 0 else ""
    return f"{prefixo}{_br(valor)}%"


def tendencia(valor: Optional[float]) -> Optional[Tendencia]:
    if _vazio(valor):
        return None
    return "alta" if valor > 0 else "queda" if valor < 0 else "neutra"


def variacao(valor: Optional[float]) -> Variacao:
    """Variação para a tela: o texto sem sinal (a seta vem da tendência)."""
    return {"texto": VAZIO if _vazio(valor) else percentual(abs(valor)), "tendencia": tendencia(valor)}


def data(valor: Union[str, date, None]) -> str:
    """"2026-12-21" -> "21/12/2026"."""
    if not valor:
        return VAZIO
    if isinstance(valor, str):
        try:
            valor = date.fromisoformat(valor[:10])
        except ValueError:
            return VAZIO
    return valor.strftime("%d/%m/%Y")


def data_curta(valor: str) -> str:
    """"2026-12-21" -> "21/12"."""
    return f"{valor[8:10]}/{valor[5:7]}"


def data_hora(valor: Union[str, float, None]) -> str:
    """ISO ou timestamp -> "28/12/2026, 14:01", no horário de Brasília."""
    if not valor:
        return VAZIO
    try:
        if isinstance(valor, (int, float)):
            momento = datetime.fromtimestamp(valor, timezone.utc)
        else:
            momento = datetime.fromisoformat(valor.replace("Z", "+00:00"))
    except (ValueError, OSError):
        return VAZIO
    if momento.tzinfo is None:
        momento = momento.replace(tzinfo=timezone.utc)
    return momento.astimezone(FUSO).strftime("%d/%m/%Y, %H:%M")


def plural(quantidade: int, singular: str, plural_: str) -> str:
    return f"{_br(quantidade, 0)} {singular if quantidade == 1 else plural_}"
