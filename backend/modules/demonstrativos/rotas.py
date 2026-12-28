"""Rotas dos demonstrativos da CVM."""

from fastapi import APIRouter, HTTPException, Response

from infra.cvm.cliente import normalizar_cnpj
from modules.demonstrativos import projecao
from modules.demonstrativos.servico import base
from modules.empresas.rotas import ticker_valido
from modules.empresas.servico import cotacoes
from modules.empresas.tickers import TICKER_TO_CNPJ

rotas = APIRouter(tags=["demonstrativos"])
CNPJS = {normalizar_cnpj(c) for c in TICKER_TO_CNPJ.values()}


def _do_cnpj(cnpj: str):
    if not base.pronta and not base.esperar(90):
        raise HTTPException(status_code=503, detail="Os dados da CVM ainda estão sendo carregados. Tente em instantes.")
    return base.do_cnpj(cnpj)


@rotas.get("/empresas/{ticker}/demonstrativos")
def demonstrativos(ticker: str, response: Response):
    """Resultados anuais para a tela: tabela e gráfico, com os eixos calculados."""
    ticker = ticker_valido(ticker)
    response.headers["Cache-Control"] = "public, max-age=3600"
    return projecao.resultados(_do_cnpj(cotacoes.cnpj_de(ticker)))


@rotas.get("/empresas/{ticker}/financials")
def financials(ticker: str):
    """Números crus por ano (rota antiga, mantida por compatibilidade)."""
    return _do_cnpj(cotacoes.cnpj_de(ticker_valido(ticker)))


@rotas.get("/financials/{cnpj}")
def financials_por_cnpj(cnpj: str):
    """Rota antiga, mantida por compatibilidade."""
    normalizado = normalizar_cnpj(cnpj)
    if normalizado not in CNPJS:
        raise HTTPException(status_code=404, detail="CNPJ não encontrado na base")
    dados = _do_cnpj(normalizado)
    if not dados:
        raise HTTPException(status_code=404, detail="Dados financeiros não encontrados")
    return dados
