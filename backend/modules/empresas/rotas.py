"""Rotas das empresas. Cada uma devolve a tela pronta: filtrada, ordenada e formatada."""

from typing import Optional

from fastapi import APIRouter, HTTPException, Response

from modules.empresas import projecao, regras
from modules.empresas.servico import ErroBrapi, cotacoes

rotas = APIRouter(tags=["empresas"])


def _todas():
    try:
        return cotacoes.todas()
    except ErroBrapi as erro:
        raise HTTPException(status_code=502, detail=str(erro))


def ticker_valido(ticker: str) -> str:
    """Aceita os tickers da lista e os novos nomes deles (ex.: AXIA3, antiga ELET3)."""
    ticker = ticker.upper()
    if not cotacoes.cnpj_de(ticker):
        raise HTTPException(status_code=404, detail=f"Não encontramos {ticker}")
    return ticker


@rotas.get("/empresas")
def listar(
    response: Response,
    busca: Optional[str] = None,
    setor: Optional[str] = None,
    ordem: Optional[str] = None,
    direcao: Optional[str] = None,
    pagina: Optional[str] = None,
    por_pagina: Optional[str] = None,
):
    """Lista de empresas, já filtrada, ordenada e paginada."""
    empresas = _todas()
    termo = regras.ler_busca(busca)
    setores = regras.setores(empresas)
    setor_lido = regras.ler_setor(setor, setores)
    ordem_lida = regras.ler_ordem(ordem)
    direcao_lida = regras.ler_direcao(direcao, ordem_lida)
    quantidade = regras.ler_por_pagina(por_pagina)

    filtradas = regras.buscar(empresas, termo)
    if setor_lido:
        filtradas = [e for e in filtradas if e.get("setor") == setor_lido]
    filtradas = regras.ordenar(filtradas, ordem_lida, direcao_lida)
    itens, pagina_atual, total_paginas = regras.paginar(filtradas, regras.ler_pagina(pagina), quantidade)

    response.headers["Cache-Control"] = "public, max-age=60"
    return projecao.pagina_da_lista(
        itens,
        total_geral=len(empresas),
        total_filtrado=len(filtradas),
        pagina=pagina_atual,
        total_paginas=total_paginas,
        por_pagina=quantidade,
        busca=termo,
        setor=setor_lido,
        ordem=ordem_lida,
        direcao=direcao_lida,
        setores=setores,
        atualizado_em=cotacoes.atualizado_em,
    )


@rotas.get("/empresas/inicio")
def inicio(response: Response):
    """Destaques da página inicial: altas, baixas, dividendos e as maiores empresas."""
    response.headers["Cache-Control"] = "public, max-age=60"
    return projecao.inicio(_todas(), cotacoes.atualizado_em)


@rotas.get("/empresas/sugestoes")
def sugestoes(busca: Optional[str] = None):
    """Autocompletar da busca: até 8 empresas."""
    termo = regras.ler_busca(busca)
    if not termo:
        return projecao.sugestoes([])
    return projecao.sugestoes(regras.buscar(_todas(), termo)[:8])


def _detalhe(ticker: str) -> dict:
    try:
        dados = cotacoes.detalhe(ticker)
    except ErroBrapi as erro:
        raise HTTPException(status_code=502, detail=str(erro))
    if not dados:
        raise HTTPException(status_code=404, detail=f"Sem cotação para {ticker}")
    return dados


@rotas.get("/empresas/{ticker}")
def detalhar(ticker: str, response: Response):
    response.headers["Cache-Control"] = "public, max-age=60"
    return projecao.detalhe(_detalhe(ticker_valido(ticker)))


@rotas.get("/empresas/{ticker}/cotacoes")
def historico(ticker: str, response: Response, periodo: Optional[str] = None):
    """Gráfico de cotação do período pedido, com os eixos já calculados."""
    periodo_lido = regras.ler_periodo(periodo)
    dados = _detalhe(ticker_valido(ticker))
    response.headers["Cache-Control"] = "public, max-age=60"
    return projecao.grafico_cotacao(dados.get("historico") or [], periodo_lido)


@rotas.get("/ticker/{ticker}/cnpj")
def cnpj(ticker: str):
    """Rota antiga, mantida por compatibilidade."""
    ticker = ticker_valido(ticker)
    return {"ticker": ticker, "cnpj": cotacoes.cnpj_de(ticker)}
