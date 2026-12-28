"""Receita, lucro, ROE e margem por ano de todas as companhias, das DFPs da CVM.

Os números de todas as companhias são calculados de uma vez, a partir dos
ZIPs que ``infra/cvm`` baixa, e salvos em ``.cache/financials.json``. Reiniciar
a API só lê esse arquivo; ele é refeito em segundo plano quando vence.
"""

from __future__ import annotations

import json
import logging
import os
import threading
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from typing import Dict, List, Optional

import pandas as pd
from pydantic import BaseModel

from infra.cvm.cliente import anos_disponiveis, arquivo_fresco, baixar_dfps, ler_dre_e_bpp, normalizar_cnpj
from modules.demonstrativos.indicadores import (
    calcular_margem_liquida,
    calcular_roe,
    lucro_liquido,
    patrimonio_liquido,
)
from modules.empresas.tickers import TICKER_TO_CNPJ
from shared.config import CACHE_DIR

log = logging.getLogger("demonstrativos")

ARQUIVO_RESULTADO = CACHE_DIR / "financials.json"
CNPJS_ACOMPANHADOS = {normalizar_cnpj(c) for c in TICKER_TO_CNPJ.values()}


class FinancialData(BaseModel):
    Ano: str
    Receita_Liquida: str
    Lucro_Liquido: str
    ROE: Optional[float]
    Margem_Liquida: Optional[float]
    # Valores em reais (os campos de texto acima vêm na escala do arquivo, em R$ mil).
    Receita: Optional[float] = None
    Lucro: Optional[float] = None
    Patrimonio: Optional[float] = None


def format_currency(value: float) -> str:
    return f"R$ {value:,.2f}".replace(",", "v").replace(".", ",").replace("v", ".")


def find_csv_files(extract_to: str, year: str):
    """Busca os CSVs consolidados da DRE e do balanço passivo (BPP) numa pasta."""
    dre_file = None
    bpp_file = None
    for file_name in os.listdir(extract_to):
        file_lower = file_name.lower()
        if "dre_con" in file_lower and year in file_lower and file_lower.endswith(".csv"):
            dre_file = os.path.join(extract_to, file_name)
        if "bpp_con" in file_lower and year in file_lower and file_lower.endswith(".csv"):
            bpp_file = os.path.join(extract_to, file_name)
    return dre_file, bpp_file


def _ultima_versao(df: pd.DataFrame) -> pd.DataFrame:
    """Uma companhia pode reapresentar a DFP; fica só a versão mais recente."""
    if "VERSAO" not in df.columns or df.empty:
        return df
    return df[df["VERSAO"] == df["VERSAO"].max()]


def _escala(df: pd.DataFrame) -> int:
    if "ESCALA_MOEDA" in df.columns and not df.empty:
        return 1 if str(df["ESCALA_MOEDA"].iloc[0]).upper().startswith("UNID") else 1000
    return 1000


def process_company_data(cnpj: str, year: int, dre_df: pd.DataFrame, bpp_df: pd.DataFrame) -> Optional[FinancialData]:
    dre_company = _ultima_versao(dre_df[dre_df["CNPJ_CIA"] == cnpj])
    bpp_company = _ultima_versao(bpp_df[bpp_df["CNPJ_CIA"] == cnpj])
    if dre_company.empty or bpp_company.empty:
        return None

    if "ORDEM_EXERC" in dre_company.columns and "ORDEM_EXERC" in bpp_company.columns:
        dre_company = dre_company[dre_company["ORDEM_EXERC"] == "ÚLTIMO"]
        bpp_company = bpp_company[bpp_company["ORDEM_EXERC"] == "ÚLTIMO"]

    receita_row = dre_company[dre_company["DS_CONTA"].str.contains("receita", case=False, na=False)]
    receita = float(receita_row["VL_CONTA"].iloc[0]) if not receita_row.empty else 0.0
    lucro = lucro_liquido(dre_company)
    patrimonio = patrimonio_liquido(bpp_company)
    if lucro is None:
        return None

    escala = _escala(dre_company)
    return FinancialData(
        Ano=str(year),
        Receita_Liquida=format_currency(receita),
        Lucro_Liquido=format_currency(lucro),
        ROE=calcular_roe(lucro, patrimonio),
        Margem_Liquida=calcular_margem_liquida(lucro, receita),
        Receita=receita * escala,
        Lucro=lucro * escala,
        Patrimonio=patrimonio * escala if patrimonio is not None else None,
    )


def _processar_ano(ano: int, caminho: Path) -> Dict[str, dict]:
    dre, bpp = ler_dre_e_bpp(caminho, CNPJS_ACOMPANHADOS)
    if dre is None or bpp is None:
        return {}
    resultado: Dict[str, dict] = {}
    bpp_por_cnpj = dict(tuple(bpp.groupby("CNPJ_CIA")))
    for cnpj, dre_cia in dre.groupby("CNPJ_CIA"):
        bpp_cia = bpp_por_cnpj.get(cnpj)
        if bpp_cia is None:
            continue
        try:
            dados = process_company_data(cnpj, ano, dre_cia, bpp_cia)
        except Exception as erro:
            log.warning("Erro ao processar %s em %s: %s", cnpj, ano, erro)
            continue
        if dados:
            resultado[cnpj] = dados.model_dump()
    return resultado


class BaseDemonstrativos:
    def __init__(self) -> None:
        self._dados: Dict[str, List[dict]] = {}
        self._atualizado_em: Optional[float] = None
        self._pronta = threading.Event()
        self._trava = threading.Lock()
        self._carregando = False
        self._ultima_tentativa = 0.0

    @property
    def pronta(self) -> bool:
        return self._pronta.is_set()

    def iniciar(self) -> None:
        CACHE_DIR.mkdir(parents=True, exist_ok=True)
        if ARQUIVO_RESULTADO.exists():
            try:
                salvo = json.loads(ARQUIVO_RESULTADO.read_text(encoding="utf-8"))
                self._dados = salvo["dados"]
                self._atualizado_em = salvo["atualizado_em"]
                self._pronta.set()
            except Exception as erro:
                log.warning("Cache da CVM ilegível, refazendo: %s", erro)
        if not arquivo_fresco(ARQUIVO_RESULTADO) or not self.pronta:
            self.atualizar_em_segundo_plano()

    def atualizar_em_segundo_plano(self) -> None:
        with self._trava:
            # Sem rede, não adianta tentar a cada requisição.
            if self._carregando or time.time() - self._ultima_tentativa < 1800:
                return
            self._carregando = True
            self._ultima_tentativa = time.time()
        threading.Thread(target=self._atualizar, name="cvm", daemon=True).start()

    def _atualizar(self) -> None:
        inicio = time.time()
        try:
            caminhos = baixar_dfps(anos_disponiveis())
            with ThreadPoolExecutor(max_workers=max(len(caminhos), 1)) as executor:
                por_ano = dict(zip(caminhos, executor.map(lambda a: _processar_ano(a, caminhos[a]) if caminhos[a] else {}, caminhos)))
            dados: Dict[str, List[dict]] = {}
            for ano in sorted(por_ano):
                for cnpj, linha in por_ano[ano].items():
                    dados.setdefault(cnpj, []).append(linha)
            if dados:
                self._dados = dados
                self._atualizado_em = time.time()
                ARQUIVO_RESULTADO.write_text(
                    json.dumps({"atualizado_em": self._atualizado_em, "dados": dados}, ensure_ascii=False),
                    encoding="utf-8",
                )
            log.info("CVM: %d companhias em %.1fs", len(dados), time.time() - inicio)
        except Exception:
            log.exception("Falha ao atualizar os dados da CVM")
        finally:
            self._pronta.set()
            with self._trava:
                self._carregando = False

    def esperar(self, segundos: float) -> bool:
        return self._pronta.wait(segundos)

    def do_cnpj(self, cnpj: str) -> List[dict]:
        if self._atualizado_em and not arquivo_fresco(ARQUIVO_RESULTADO):
            self.atualizar_em_segundo_plano()
        return self._dados.get(normalizar_cnpj(cnpj), [])

    def total(self) -> int:
        return len(self._dados)


base = BaseDemonstrativos()
