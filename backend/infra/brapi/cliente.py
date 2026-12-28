"""Chamadas HTTP à brapi e leitura da resposta para um formato interno.

Só fala com a brapi; cache, regras e textos de tela ficam em ``modules/empresas``.
"""

from __future__ import annotations

import os
import time
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

import requests

URL = "https://brapi.dev/api/quote/{tickers}"
MODULOS = "summaryProfile,defaultKeyStatistics,financialData"


class ErroBrapi(Exception):
    def __init__(self, mensagem: str, status: int = 0, do_plano: bool = False):
        super().__init__(mensagem)
        self.status = status
        self.do_plano = do_plano

    @property
    def recusado(self) -> bool:
        """Token inválido ou recurso fora do plano: insistir só gasta a cota."""
        return self.status in (401, 403) or self.do_plano


def _token() -> str:
    return os.getenv("BRAPI_TOKEN", "")


def num(valor: Any) -> Optional[float]:
    try:
        numero = float(valor)
    except (TypeError, ValueError):
        return None
    return None if numero != numero else numero


def _pct(valor: Any) -> Optional[float]:
    numero = num(valor)
    return None if numero is None else round(numero * 100, 2)


class ClienteBrapi:
    def __init__(self) -> None:
        self._sessao = requests.Session()

    def cotacoes(self, tickers: List[str], historico: bool = False) -> List[dict]:
        """Uma requisição para vários tickers. Se o plano recusar o lote, divide ao meio."""
        if not _token():
            raise ErroBrapi("BRAPI_TOKEN não configurado no back-end")
        params = {"modules": MODULOS, "dividends": "true", "token": _token()}
        if historico:
            params.update({"range": "1y", "interval": "1d"})
        for tentativa in range(4):
            resposta = self._sessao.get(URL.format(tickers=",".join(tickers)), params=params, timeout=20)
            if resposta.status_code == 429:
                time.sleep(2 ** (tentativa + 1))
                continue
            if resposta.status_code == 404:
                return []
            # "Seu plano permite…", "não está disponível no seu plano", "requer o plano…"
            if resposta.status_code in (400, 402, 403) and "plano" in resposta.text.lower():
                raise ErroBrapi(f"brapi recusou pelo plano: {resposta.text[:200]}", resposta.status_code, do_plano=True)
            if resposta.status_code == 400 and len(tickers) > 1:
                meio = len(tickers) // 2
                return self.cotacoes(tickers[:meio], historico) + self.cotacoes(tickers[meio:], historico)
            if resposta.status_code >= 400:
                raise ErroBrapi(f"brapi respondeu {resposta.status_code}: {resposta.text[:200]}", resposta.status_code)
            return [ler_cotacao(r) for r in resposta.json().get("results") or [] if r.get("symbol")]
        raise ErroBrapi("brapi: limite de requisições atingido", 429)


def ler_cotacao(r: dict) -> dict:
    """Resposta da brapi -> números e textos crus, com nomes em português."""
    estat = r.get("defaultKeyStatistics") or {}
    fin = r.get("financialData") or {}
    perfil = r.get("summaryProfile") or {}
    logo = r.get("logourl")
    return {
        "ticker": r.get("symbol"),
        "nome": r.get("longName") or r.get("shortName") or r.get("symbol"),
        "nomeCurto": r.get("shortName"),
        # A brapi devolve um ícone genérico para quem não tem logo.
        "logo": None if not logo or logo.endswith("BRAPI.svg") else logo,
        "setor": perfil.get("sector"),
        "industria": perfil.get("industry"),
        "descricao": perfil.get("longBusinessSummary"),
        "site": perfil.get("website"),
        "cidade": perfil.get("city"),
        "funcionarios": perfil.get("fullTimeEmployees"),
        "preco": num(r.get("regularMarketPrice")) or num(fin.get("currentPrice")),
        "variacao": num(r.get("regularMarketChangePercent")),
        "volume": num(r.get("regularMarketVolume")),
        "valorMercado": num(r.get("marketCap")),
        "min52": num(r.get("fiftyTwoWeekLow")),
        "max52": num(r.get("fiftyTwoWeekHigh")),
        "pl": num(r.get("priceEarnings")) or num(estat.get("trailingPE")),
        "pvp": num(estat.get("priceToBook")),
        "roe": _pct(fin.get("returnOnEquity")),
        "margemLiquida": _pct(fin.get("profitMargins")),
        "dividaLiquidaEbitda": num(fin.get("netDebtToEbitda")),
        "evEbitda": num(estat.get("enterpriseToEbitda")),
        "atualizadoEm": r.get("regularMarketTime"),
        "proventos": [
            {
                "tipo": (d.get("label") or "").strip(),
                "valor": num(d.get("rate")),
                "dataCom": (d.get("lastDatePrior") or "")[:10] or None,
                "pagamento": (d.get("paymentDate") or "")[:10] or None,
            }
            for d in (r.get("dividendsData") or {}).get("cashDividends") or []
        ],
        "historico": sorted(
            (
                {"data": datetime.fromtimestamp(p["date"], timezone.utc).date().isoformat(), "fechamento": p["close"]}
                for p in r.get("historicalDataPrice") or []
                if p.get("close") is not None and p.get("date")
            ),
            key=lambda p: p["data"],
        ),
    }
