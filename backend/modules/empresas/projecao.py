"""Empresas no formato que cada tela exibe, com todos os textos prontos.

Números só vão crus quando servem para desenhar (posição num gráfico, na
barra de 52 semanas); todo o resto já sai formatado.
"""

from __future__ import annotations

from typing import List, Optional

from modules.empresas import regras
from shared import formatacao as fmt
from shared.graficos import eixo

DICAS = {
    "pl": "Preço ÷ lucro por ação",
    "pvp": "Preço ÷ valor patrimonial por ação",
    "roe": "Lucro líquido ÷ patrimônio líquido",
    "dy": "Proventos com data-com nos últimos 12 meses ÷ preço",
    "margemLiquida": "Lucro líquido ÷ receita",
    "dividaLiquidaEbitda": "Dívida líquida ÷ EBITDA",
    "evEbitda": "Valor da firma ÷ EBITDA",
}

TIPOS_DE_PROVENTO = {"DIVIDENDO": "Dividendo", "JCP": "JCP", "RENDIMENTO": "Rendimento"}


def _identificacao(e: dict) -> dict:
    return {"ticker": e["ticker"], "nome": e.get("nome") or e["ticker"], "logo": e.get("logo"), "iniciais": e["ticker"][:4]}


def linha(e: dict) -> dict:
    """Uma empresa na lista e nos cards."""
    return {
        **_identificacao(e),
        "setor": e.get("setor"),
        "preco": fmt.moeda(e.get("preco")),
        "variacao": fmt.variacao(e.get("variacao")),
        "pl": fmt.numero(e.get("pl")),
        "pvp": fmt.numero(e.get("pvp")),
        "roe": fmt.percentual(e.get("roe")),
        "dy": fmt.percentual(e.get("dy")),
        "valorMercado": fmt.moeda_compacta(e.get("valorMercado")),
    }


def compacto(e: dict, destaque: dict) -> dict:
    """Uma empresa nas listas curtas da página inicial."""
    return {**_identificacao(e), "preco": fmt.moeda(e.get("preco")), "destaque": destaque}


def pagina_da_lista(
    itens: List[dict],
    *,
    total_geral: int,
    total_filtrado: int,
    pagina: int,
    total_paginas: int,
    por_pagina: int,
    busca: Optional[str],
    setor: Optional[str],
    ordem: str,
    direcao: str,
    setores: List[str],
    atualizado_em: float,
) -> dict:
    filtrando = bool(busca or setor)
    primeiro = (pagina - 1) * por_pagina + 1 if total_filtrado else 0
    ultimo = min(pagina * por_pagina, total_filtrado)
    vazio = None
    if not total_filtrado:
        vazio = {
            "titulo": "Nenhuma empresa encontrada",
            "descricao": f"Nada corresponde a “{busca}”{f' em {setor}' if setor else ''}." if busca else "Tente outro setor.",
        }
    return {
        "titulo": "Empresas",
        "descricao": f"{fmt.plural(total_geral, 'empresa listada', 'empresas listadas')} na B3. "
        f"Cotações atualizadas em {fmt.data_hora(atualizado_em)}.",
        "itens": [linha(e) for e in itens],
        "resultado": fmt.plural(total_filtrado, "empresa encontrada", "empresas encontradas") if filtrando else None,
        "vazio": vazio,
        "paginacao": {
            "pagina": pagina,
            "totalPaginas": total_paginas,
            "faixa": f"{primeiro}–{ultimo} de {fmt.numero(total_filtrado, 0)}" if total_filtrado else None,
            "paginas": regras.paginas_visiveis(pagina, total_paginas),
            "anterior": pagina - 1 if pagina > 1 else None,
            "proxima": pagina + 1 if pagina < total_paginas else None,
        },
        "filtros": {
            "busca": busca or "",
            "setor": setor or "",
            "ordem": ordem,
            "direcao": direcao,
            "setores": [{"valor": "", "rotulo": "Todos os setores"}] + [{"valor": s, "rotulo": s} for s in setores],
            "ordens": [{"valor": v, "rotulo": r} for v, r in regras.ORDENS.items()],
            "direcaoPadrao": regras.DIRECAO_PADRAO,
        },
        # Colunas da tabela, na ordem em que aparecem.
        "colunas": [
            {"campo": "preco", "rotulo": "Preço"},
            {"campo": "variacao", "rotulo": "Dia"},
            {"campo": "pl", "rotulo": "P/L", "dica": DICAS["pl"]},
            {"campo": "pvp", "rotulo": "P/VP", "dica": DICAS["pvp"]},
            {"campo": "roe", "rotulo": "ROE", "dica": DICAS["roe"]},
            {"campo": "dy", "rotulo": "DY", "dica": DICAS["dy"]},
            {"campo": "valorMercado", "rotulo": "Valor de mercado"},
        ],
    }


def sugestoes(itens: List[dict]) -> dict:
    return {
        "itens": [{**compacto(e, fmt.variacao(e.get("variacao")))} for e in itens],
        "vazio": "Nenhuma empresa encontrada." if not itens else None,
    }


def inicio(empresas: List[dict], atualizado_em: float) -> dict:
    d = regras.destaques(empresas)
    total = len(empresas)
    dy = lambda e: {"texto": f"DY {fmt.percentual(e['dy'])}", "tendencia": "alta"}  # noqa: E731
    return {
        "selo": f"{fmt.plural(total, 'empresa da B3 acompanhada', 'empresas da B3 acompanhadas')}",
        "atualizadoEm": f"Atualizado em {fmt.data_hora(atualizado_em)}",
        "numeros": [
            {"icone": "empresas", "valor": fmt.numero(total, 0), "rotulo": "empresas listadas"},
            {"icone": "setores", "valor": fmt.numero(len(regras.setores(empresas)), 0), "rotulo": "setores da economia"},
            {"icone": "demonstrativos", "valor": "5 anos", "rotulo": "de demonstrativos da CVM"},
            {"icone": "proventos", "valor": "12 meses", "rotulo": "de proventos no DY"},
        ],
        "altas": [compacto(e, fmt.variacao(e["variacao"])) for e in d["altas"]],
        "baixas": [compacto(e, fmt.variacao(e["variacao"])) for e in d["baixas"]],
        "dividendos": [compacto(e, dy(e)) for e in d["dividendos"]],
        "maiores": [linha(e) for e in d["maiores"]],
    }


def _faixa_52(e: dict) -> Optional[dict]:
    minimo, maximo, preco = e.get("min52"), e.get("max52"), e.get("preco")
    if minimo is None or maximo is None or preco is None or maximo <= minimo:
        return None
    posicao = max(0.0, min(100.0, (preco - minimo) / (maximo - minimo) * 100))
    return {"minimo": fmt.moeda(minimo), "maximo": fmt.moeda(maximo), "posicao": round(posicao, 1)}


def _tipo(provento: dict) -> str:
    rotulo = (provento.get("tipo") or "").upper()
    return TIPOS_DE_PROVENTO.get(rotulo, rotulo.title() or "Provento")


def _site(url: Optional[str]) -> Optional[dict]:
    if not url:
        return None
    completo = url if url.startswith("http") else f"https://{url}"
    return {"url": completo, "texto": completo.split("://", 1)[1].rstrip("/")}


def detalhe(e: dict) -> dict:
    rent = regras.rentabilidade(e.get("historico") or [])
    tom = lambda campo: fmt.tendencia(e.get(campo))  # noqa: E731
    proventos = sorted(e.get("proventos") or [], key=lambda p: p.get("dataCom") or p.get("pagamento") or "", reverse=True)[:24]
    funcionarios = e.get("funcionarios")
    sobre = None
    if e.get("descricao") or e.get("site"):
        sobre = {
            "titulo": "Sobre a empresa",
            "descricao": e.get("descricao"),
            "site": _site(e.get("site")),
            "cidade": (e.get("cidade") or "").title() or None,
            "funcionarios": fmt.plural(int(funcionarios), "funcionário", "funcionários") if funcionarios else None,
            "cnpj": f"CNPJ {e['cnpj']}" if e.get("cnpj") else None,
        }
    return {
        **_identificacao(e),
        "setor": e.get("setor"),
        "industria": e.get("industria"),
        "cotacao": {
            "rotulo": "Cotação",
            "preco": fmt.moeda(e.get("preco")),
            "variacao": fmt.variacao(e.get("variacao")),
            "atualizadoEm": f"Atualizado em {fmt.data_hora(e.get('atualizadoEm'))}",
        },
        "faixa52": _faixa_52(e),
        "indicadores": [
            {"rotulo": "P/L", "valor": fmt.numero(e.get("pl")), "dica": DICAS["pl"], "tendencia": None},
            {"rotulo": "P/VP", "valor": fmt.numero(e.get("pvp")), "dica": DICAS["pvp"], "tendencia": None},
            {"rotulo": "ROE", "valor": fmt.percentual(e.get("roe")), "dica": DICAS["roe"], "tendencia": tom("roe")},
            {"rotulo": "Dividend yield", "valor": fmt.percentual(e.get("dy")), "dica": DICAS["dy"], "tendencia": tom("dy")},
            {"rotulo": "Margem líquida", "valor": fmt.percentual(e.get("margemLiquida")), "dica": DICAS["margemLiquida"], "tendencia": tom("margemLiquida")},
            {"rotulo": "Dív. líq./EBITDA", "valor": fmt.numero(e.get("dividaLiquidaEbitda")), "dica": DICAS["dividaLiquidaEbitda"], "tendencia": None},
            {"rotulo": "EV/EBITDA", "valor": fmt.numero(e.get("evEbitda")), "dica": DICAS["evEbitda"], "tendencia": None},
            {"rotulo": "Valor de mercado", "valor": fmt.moeda_compacta(e.get("valorMercado")), "dica": None, "tendencia": None},
        ],
        "rentabilidade": {
            "titulo": "Rentabilidade",
            "descricao": "Variação do preço, sem proventos",
            "itens": [
                {"rotulo": rotulo, "variacao": fmt.variacao(rent.get(chave))}
                for chave, rotulo in (("1M", "1 mês"), ("3M", "3 meses"), ("6M", "6 meses"), ("Ano", "No ano"), ("12M", "12 meses"))
            ],
        },
        "proventos": {
            "titulo": "Proventos",
            "descricao": f"Dividend yield de 12 meses: {fmt.percentual(e.get('dy'))}",
            "vazio": "Nenhum provento registrado" if not proventos else None,
            "itens": [
                {
                    "tipo": _tipo(p),
                    "dataCom": fmt.data(p.get("dataCom")),
                    "pagamento": fmt.data(p.get("pagamento")),
                    "valor": fmt.moeda(p.get("valor"), casas=4) if p.get("valor") is not None else fmt.VAZIO,
                }
                for p in proventos
            ],
        },
        "sobre": sobre,
    }


def grafico_cotacao(historico: List[dict], periodo: str) -> dict:
    pontos = regras.historico_do_periodo(historico, periodo)
    variacao = None
    if len(pontos) > 1 and pontos[0]["fechamento"]:
        variacao = round((pontos[-1]["fechamento"] / pontos[0]["fechamento"] - 1) * 100, 2)
    valores = [p["fechamento"] for p in pontos]
    marcas, dominio = eixo(min(valores, default=None), max(valores, default=None), lambda v: fmt.numero(v, 0))
    return {
        "titulo": "Cotação",
        "periodo": periodo,
        "periodos": [{"valor": p, "rotulo": p} for p in regras.PERIODOS],
        "descricao": "No período:" if variacao is not None else None,
        "variacao": fmt.variacao(variacao) if variacao is not None else None,
        "vazio": "Sem histórico de cotação" if len(pontos) < 2 else None,
        "pontos": [
            {"valor": p["fechamento"], "rotulo": fmt.data_curta(p["data"]), "dica": fmt.data(p["data"]), "valorTexto": fmt.moeda(p["fechamento"])}
            for p in pontos
        ],
        "eixoY": {"marcas": marcas, "dominio": dominio},
    }

