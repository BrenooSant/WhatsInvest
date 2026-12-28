"""Regras das empresas: leitura dos parâmetros, busca, ordem, página e indicadores.

Tudo o que a lista mostra já sai daqui filtrado, ordenado e paginado.
"""

from __future__ import annotations

import unicodedata
from datetime import date, datetime, timedelta, timezone
from typing import Dict, List, Optional, Tuple

from shared.erros import DadosInvalidos

POR_PAGINA = 24
MAXIMO_POR_PAGINA = 100
MAXIMO_DE_LETRAS = 40

ORDENS = {
    "valorMercado": "Valor de mercado",
    "variacao": "Variação do dia",
    "dy": "Dividend yield",
    "roe": "ROE",
    "pl": "P/L",
    "pvp": "P/VP",
    "preco": "Preço",
    "ticker": "Ticker (A–Z)",
}
# Direção de quando o usuário escolhe a ordem sem dizer a direção.
DIRECAO_PADRAO = {campo: ("asc" if campo == "ticker" else "desc") for campo in ORDENS}

PERIODOS = {"1M": 30, "3M": 91, "6M": 182, "12M": 366}
PERIODO_PADRAO = "12M"


def normalizar(texto: str) -> str:
    sem_acento = unicodedata.normalize("NFD", texto)
    return "".join(c for c in sem_acento if unicodedata.category(c) != "Mn").lower()


# --- parâmetros -------------------------------------------------------------

def ler_busca(valor: Optional[str]) -> Optional[str]:
    """Vazio = sem busca. Com uma letra só a API recusa, com a mensagem para o campo."""
    if valor is None:
        return None
    texto = valor.strip()
    if not texto:
        return None
    if len(texto) < 2:
        raise DadosInvalidos({"busca": "Digite ao menos 2 letras."})
    if len(texto) > MAXIMO_DE_LETRAS:
        raise DadosInvalidos({"busca": f"Use no máximo {MAXIMO_DE_LETRAS} caracteres."})
    return texto


def ler_ordem(valor: Optional[str]) -> str:
    if not valor:
        return "valorMercado"
    if valor not in ORDENS:
        raise DadosInvalidos({"ordem": "Ordenação desconhecida."})
    return valor


def ler_direcao(valor: Optional[str], ordem: str) -> str:
    if not valor:
        return DIRECAO_PADRAO[ordem]
    if valor not in ("asc", "desc"):
        raise DadosInvalidos({"direcao": "Use asc ou desc."})
    return valor


def ler_pagina(valor: Optional[str]) -> int:
    if not valor:
        return 1
    try:
        pagina = int(valor)
    except ValueError:
        raise DadosInvalidos({"pagina": "Página inválida."})
    if pagina < 1:
        raise DadosInvalidos({"pagina": "Página inválida."})
    return pagina


def ler_por_pagina(valor: Optional[str]) -> int:
    if not valor:
        return POR_PAGINA
    try:
        quantidade = int(valor)
    except ValueError:
        raise DadosInvalidos({"por_pagina": "Quantidade inválida."})
    if not 1 <= quantidade <= MAXIMO_POR_PAGINA:
        raise DadosInvalidos({"por_pagina": f"Use de 1 a {MAXIMO_POR_PAGINA}."})
    return quantidade


def ler_setor(valor: Optional[str], setores: List[str]) -> Optional[str]:
    if not valor:
        return None
    if valor not in setores:
        raise DadosInvalidos({"setor": "Setor desconhecido."})
    return valor


def ler_periodo(valor: Optional[str]) -> str:
    if not valor:
        return PERIODO_PADRAO
    if valor not in PERIODOS:
        raise DadosInvalidos({"periodo": "Período desconhecido."})
    return valor


# --- lista ------------------------------------------------------------------

def buscar(empresas: List[dict], termo: Optional[str]) -> List[dict]:
    """Ticker ou nome, sem acento nem caixa. Quem começa pelo termo vem primeiro."""
    if not termo:
        return empresas
    busca = normalizar(termo)
    achadas = [e for e in empresas if busca in normalizar(e["ticker"]) or busca in normalizar(e.get("nome") or "")]
    return sorted(achadas, key=lambda e: not normalizar(e["ticker"]).startswith(busca))


def ordenar(empresas: List[dict], ordem: str, direcao: str) -> List[dict]:
    desc = direcao == "desc"
    if ordem == "ticker":
        return sorted(empresas, key=lambda e: e["ticker"], reverse=desc)
    com_valor = [e for e in empresas if e.get(ordem) is not None]
    sem_valor = [e for e in empresas if e.get(ordem) is None]
    # Sem valor vai sempre para o fim, em qualquer direção.
    return sorted(com_valor, key=lambda e: e[ordem], reverse=desc) + sem_valor


def paginar(itens: List[dict], pagina: int, por_pagina: int) -> Tuple[List[dict], int, int]:
    """Devolve a página, o número da página (limitado ao total) e o total de páginas."""
    total_paginas = max(1, -(-len(itens) // por_pagina))
    pagina = min(pagina, total_paginas)
    inicio = (pagina - 1) * por_pagina
    return itens[inicio:inicio + por_pagina], pagina, total_paginas


def paginas_visiveis(atual: int, total: int) -> List[Optional[int]]:
    """[1, 2, 3, None, 11]: None é o "…" entre páginas."""
    if total <= 7:
        return list(range(1, total + 1))
    paginas = sorted(p for p in {1, total, atual - 1, atual, atual + 1} if 1 <= p <= total)
    resultado: List[Optional[int]] = []
    for i, p in enumerate(paginas):
        if i and p - paginas[i - 1] > 1:
            resultado.append(None)
        resultado.append(p)
    return resultado


def setores(empresas: List[dict]) -> List[str]:
    return sorted({e["setor"] for e in empresas if e.get("setor")}, key=normalizar)


# --- indicadores ------------------------------------------------------------

def _data(texto: Optional[str]) -> Optional[date]:
    if not texto:
        return None
    try:
        return date.fromisoformat(texto[:10])
    except ValueError:
        return None


def dividend_yield(proventos: List[dict], preco: Optional[float], hoje: Optional[date] = None) -> Optional[float]:
    """Proventos com data-com nos últimos 12 meses ÷ preço, em %."""
    if not preco:
        return None
    hoje = hoje or datetime.now(timezone.utc).date()
    limite = hoje - timedelta(days=365)
    total = sum(
        p.get("valor") or 0.0
        for p in proventos
        if (d := _data(p.get("dataCom")) or _data(p.get("pagamento"))) and limite <= d <= hoje
    )
    return round(total / preco * 100, 2)


def rentabilidade(historico: List[dict]) -> Dict[str, Optional[float]]:
    """Variação do fechamento em cada janela, em %, contada do último pregão."""
    if not historico:
        return {}
    atual = historico[-1]
    hoje = date.fromisoformat(atual["data"])

    def variacao_desde(base: Optional[dict]) -> Optional[float]:
        if not base or not base["fechamento"]:
            return None
        return round((atual["fechamento"] / base["fechamento"] - 1) * 100, 2)

    resultado: Dict[str, Optional[float]] = {}
    for nome, dias in (("1M", 30), ("3M", 91), ("6M", 182), ("12M", 365)):
        alvo = (hoje - timedelta(days=dias)).isoformat()
        anteriores = [p for p in historico if p["data"] <= alvo]
        base = anteriores[-1] if anteriores else (historico[0] if nome == "12M" else None)
        resultado[nome] = variacao_desde(base)
    anteriores = [p for p in historico if p["data"] < f"{hoje.year}-01-01"]
    resultado["Ano"] = variacao_desde(anteriores[-1] if anteriores else None)
    return resultado


def historico_do_periodo(historico: List[dict], periodo: str) -> List[dict]:
    if not historico:
        return []
    corte = (date.fromisoformat(historico[-1]["data"]) - timedelta(days=PERIODOS[periodo])).isoformat()
    return [p for p in historico if p["data"] >= corte]


def com_indicadores(cotacao: dict) -> dict:
    """Acrescenta o que a API calcula sobre a cotação crua (hoje, o DY)."""
    return {**cotacao, "dy": dividend_yield(cotacao.get("proventos") or [], cotacao.get("preco"))}


# --- destaques da página inicial ----------------------------------------------

VOLUME_MINIMO = 100_000  # Fora disso, uma variação grande é ruído de pouca negociação.
DY_MAXIMO = 40  # Acima disso costuma ser provento extraordinário, não rendimento.


def destaques(empresas: List[dict], quantidade: int = 5) -> Dict[str, List[dict]]:
    negociadas = [e for e in empresas if e.get("variacao") is not None and (e.get("volume") or 0) > VOLUME_MINIMO]
    por_variacao = sorted(negociadas, key=lambda e: e["variacao"], reverse=True)
    pagadoras = [e for e in empresas if e.get("dy") and 0 < e["dy"] < DY_MAXIMO]
    return {
        "altas": por_variacao[:quantidade],
        "baixas": list(reversed(por_variacao[-quantidade:])),
        "dividendos": sorted(pagadoras, key=lambda e: e["dy"], reverse=True)[:quantidade],
        "maiores": ordenar(empresas, "valorMercado", "desc")[:8],
    }
