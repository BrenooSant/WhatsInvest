"""Cotações de todas as empresas acompanhadas, com cache no servidor.

A lista é buscada em lotes na brapi e guardada em memória e em
``.cache/cotacoes.json``. Depois de BRAPI_TTL_MIN, a próxima requisição dispara
a atualização em segundo plano e recebe na hora o que já havia.
"""

from __future__ import annotations

import json
import logging
import os
import threading
import time
from concurrent.futures import ThreadPoolExecutor
from typing import Dict, List, Optional

from infra.brapi.cliente import ClienteBrapi, ErroBrapi
from modules.empresas.regras import com_indicadores
from modules.empresas.tickers import TICKER_TO_CNPJ
from shared.config import CACHE_DIR

log = logging.getLogger("cotacoes")

TTL_LISTA = float(os.getenv("BRAPI_TTL_MIN", "15")) * 60
TTL_DETALHE = float(os.getenv("BRAPI_TTL_DETALHE_MIN", "15")) * 60
TAMANHO_LOTE = int(os.getenv("BRAPI_LOTE", "20"))
ARQUIVO_LISTA = CACHE_DIR / "cotacoes.json"
ARQUIVO_APELIDOS = CACHE_DIR / "apelidos.json"

__all__ = ["Cotacoes", "cotacoes", "ErroBrapi"]


class Cotacoes:
    def __init__(self, cliente: Optional[ClienteBrapi] = None) -> None:
        self._cliente = cliente or ClienteBrapi()
        self._lista: Dict[str, dict] = {}
        self._lista_em = 0.0
        self._lista_pronta = threading.Event()
        self._trava = threading.Lock()
        self._atualizando = False
        self._ultima_tentativa = 0.0
        self._detalhes: Dict[str, tuple] = {}
        # Ticker novo -> ticker da nossa lista (fusões e renomeações, como ELET3 -> AXIA3).
        self._apelidos: Dict[str, str] = {}
        self._sem_cotacao: set = set()

    # --- tickers ------------------------------------------------------------

    def ticker_original(self, ticker: str) -> Optional[str]:
        ticker = ticker.upper()
        return ticker if ticker in TICKER_TO_CNPJ else self._apelidos.get(ticker)

    def cnpj_de(self, ticker: str) -> Optional[str]:
        original = self.ticker_original(ticker)
        return TICKER_TO_CNPJ.get(original) if original else None

    # --- lista --------------------------------------------------------------

    def iniciar(self) -> None:
        CACHE_DIR.mkdir(parents=True, exist_ok=True)
        if ARQUIVO_APELIDOS.exists():
            try:
                self._apelidos = json.loads(ARQUIVO_APELIDOS.read_text(encoding="utf-8"))
            except Exception:
                self._apelidos = {}
        if ARQUIVO_LISTA.exists():
            try:
                salvo = json.loads(ARQUIVO_LISTA.read_text(encoding="utf-8"))
                # Arquivos de versões antigas não têm os proventos: o DY fica vazio até a próxima atualização.
                self._lista = {e["ticker"]: {"proventos": [], **e} for e in salvo["empresas"]}
                self._lista_em = salvo["atualizado_em"]
                self._lista_pronta.set()
            except Exception as erro:
                log.warning("Cache de cotações ilegível: %s", erro)
        if time.time() - self._lista_em > TTL_LISTA:
            self._atualizar_em_segundo_plano()

    def _atualizar_em_segundo_plano(self) -> None:
        with self._trava:
            # Depois de uma falha, espera 5 minutos antes de tentar de novo.
            if self._atualizando or time.time() - self._ultima_tentativa < 300:
                return
            self._atualizando = True
            self._ultima_tentativa = time.time()
        threading.Thread(target=self._atualizar, name="cotacoes", daemon=True).start()

    def _atualizar(self) -> None:
        inicio = time.time()
        try:
            tickers = list(TICKER_TO_CNPJ)
            lotes = [tickers[i:i + TAMANHO_LOTE] for i in range(0, len(tickers), TAMANHO_LOTE)]
            falhos: List[List[str]] = []
            recusado = threading.Event()

            def buscar(lote: List[str]) -> List[dict]:
                if recusado.is_set():
                    falhos.append(lote)
                    return []
                try:
                    return self._cliente.cotacoes(lote)
                except ErroBrapi as erro:
                    if erro.recusado:
                        recusado.set()
                    log.warning("Lote %s falhou: %s", lote[0], erro)
                except Exception as erro:
                    log.warning("Lote %s falhou: %s", lote[0], erro)
                falhos.append(lote)
                return []

            with ThreadPoolExecutor(max_workers=2) as executor:
                resultados = [r for lote in executor.map(buscar, lotes) for r in lote]

            if recusado.is_set():
                # Insistir só gasta a cota; fica o que já havia até a próxima tentativa.
                log.error("brapi recusou o token; cotações mantidas do cache anterior")
                return

            # Os lotes que bateram no limite vão de novo, um de cada vez.
            for lote in list(falhos):
                time.sleep(2)
                try:
                    resultados += self._cliente.cotacoes(lote)
                    falhos.remove(lote)
                except Exception as erro:
                    log.warning("Lote %s falhou de novo: %s", lote[0], erro)

            # Só dá para concluir que um ticker mudou de nome se o lote dele respondeu.
            sem_resposta = {t for lote in falhos for t in lote}
            self._descobrir_apelidos([t for t in tickers if t not in sem_resposta], resultados)

            novos = {}
            for cotacao in resultados:
                cnpj = self.cnpj_de(cotacao["ticker"])
                if cnpj:
                    cotacao.pop("historico", None)
                    novos[cotacao["ticker"]] = {**cotacao, "cnpj": cnpj}
            if novos:
                # Mantém o que já havia para tickers que falharam desta vez.
                self._lista = {**self._lista, **novos}
                self._lista_em = time.time()
                ARQUIVO_LISTA.write_text(
                    json.dumps({"atualizado_em": self._lista_em, "empresas": list(self._lista.values())}, ensure_ascii=False),
                    encoding="utf-8",
                )
            log.info("brapi: %d empresas em %.1fs", len(novos), time.time() - inicio)
        finally:
            self._lista_pronta.set()
            with self._trava:
                self._atualizando = False

    def _descobrir_apelidos(self, tickers: List[str], resultados: List[dict]) -> None:
        """Num lote não dá para saber qual ticker antigo virou qual novo; um a um, dá."""
        devolvidos = {r["ticker"] for r in resultados}
        conhecidos = set(self._apelidos.values()) | self._sem_cotacao
        mudou = False
        for ticker in (t for t in tickers if t not in devolvidos and t not in conhecidos):
            try:
                encontrados = self._cliente.cotacoes([ticker])
            except ErroBrapi as erro:
                log.warning("Não deu para verificar %s: %s", ticker, erro)
                if erro.recusado:
                    break
                continue
            novo = encontrados[0]["ticker"] if encontrados else None
            if novo and novo != ticker:
                self._apelidos[novo] = ticker
                mudou = True
                log.info("%s agora é negociado como %s", ticker, novo)
            elif not novo:
                self._sem_cotacao.add(ticker)
        if mudou:
            ARQUIVO_APELIDOS.write_text(json.dumps(self._apelidos, ensure_ascii=False, indent=2), encoding="utf-8")

    def todas(self, esperar: float = 60) -> List[dict]:
        """Todas as empresas, com os indicadores calculados pela API."""
        if time.time() - self._lista_em > TTL_LISTA:
            self._atualizar_em_segundo_plano()
        self._lista_pronta.wait(esperar)
        return [com_indicadores(e) for e in self._lista.values()]

    @property
    def atualizado_em(self) -> float:
        return self._lista_em

    # --- uma empresa --------------------------------------------------------

    def detalhe(self, ticker: str) -> Optional[dict]:
        ticker = ticker.upper()
        guardado = self._detalhes.get(ticker)
        if guardado and time.time() - guardado[0] < TTL_DETALHE:
            return guardado[1]
        try:
            resultados = self._cliente.cotacoes([ticker], historico=True)
        except ErroBrapi as erro:
            # Plano sem acesso ao detalhe: a página abre com o que a lista já tem, sem gráfico.
            base = self._lista.get(self.ticker_original(ticker)) or self._lista.get(ticker)
            if not erro.recusado or not base:
                raise
            log.warning("brapi recusou o detalhe de %s; usando o cache da lista", ticker)
            dados = com_indicadores({"historico": [], **base})
            self._detalhes[ticker] = (time.time(), dados)
            return dados
        if not resultados:
            return None
        cotacao = resultados[0]
        dados = com_indicadores({**cotacao, "cnpj": self.cnpj_de(cotacao["ticker"]) or self.cnpj_de(ticker)})
        self._detalhes[ticker] = (time.time(), dados)
        return dados


cotacoes = Cotacoes()
