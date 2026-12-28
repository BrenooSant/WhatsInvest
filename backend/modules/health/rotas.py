from fastapi import APIRouter

from modules.demonstrativos.servico import base
from modules.empresas.servico import cotacoes
from modules.empresas.tickers import TICKER_TO_CNPJ

rotas = APIRouter(tags=["health"])


@rotas.get("/health")
def health():
    return {
        "status": "saudável",
        "tickers_loaded": len(TICKER_TO_CNPJ),
        "cvm_pronta": base.pronta,
        "cvm_companhias": base.total(),
        "cotacoes_atualizadas_em": cotacoes.atualizado_em or None,
        "version": "3.0.0",
    }
