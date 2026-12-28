"""Download e leitura das DFPs nos dados abertos da CVM.

Só fala com a CVM e devolve os CSVs como DataFrames; quem calcula os
indicadores é ``modules/demonstrativos``.

Cada ZIP anual fica salvo em ``.cache/`` e só é baixado de novo depois de
``CVM_TTL_HORAS``. Sem rede, a cópia antiga continua valendo.
"""

from __future__ import annotations

import logging
import os
import time
import zipfile
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime
from pathlib import Path
from typing import Dict, Iterable, List, Optional, Tuple

import pandas as pd
import requests

from shared.config import CACHE_DIR

log = logging.getLogger("cvm")

CVM_TTL_HORAS = float(os.getenv("CVM_TTL_HORAS", "24"))
PRIMEIRO_ANO = int(os.getenv("CVM_PRIMEIRO_ANO", "2021"))
URL_DFP = "https://dados.cvm.gov.br/dados/CIA_ABERTA/DOC/DFP/DADOS/dfp_cia_aberta_{ano}.zip"
COLUNAS = ["CNPJ_CIA", "VERSAO", "ESCALA_MOEDA", "ORDEM_EXERC", "DT_FIM_EXERC", "CD_CONTA", "DS_CONTA", "VL_CONTA"]


def normalizar_cnpj(cnpj: str) -> str:
    return "".join(filter(str.isdigit, str(cnpj)))


def arquivo_fresco(caminho: Path, horas: float = CVM_TTL_HORAS) -> bool:
    return caminho.exists() and (time.time() - caminho.stat().st_mtime) < horas * 3600


def anos_disponiveis() -> List[int]:
    return list(range(PRIMEIRO_ANO, datetime.now().year + 1))


def _baixar_zip(ano: int, sessao: requests.Session) -> Optional[Path]:
    destino = CACHE_DIR / f"dfp_{ano}.zip"
    if arquivo_fresco(destino):
        return destino
    try:
        resposta = sessao.get(URL_DFP.format(ano=ano), timeout=120)
        if resposta.status_code == 404:
            return None
        resposta.raise_for_status()
        temporario = destino.with_suffix(".tmp")
        temporario.write_bytes(resposta.content)
        temporario.replace(destino)
        log.info("DFP %s baixada (%.1f MB)", ano, len(resposta.content) / 1e6)
        return destino
    except Exception as erro:
        log.warning("Falha ao baixar a DFP %s: %s", ano, erro)
        return destino if destino.exists() else None


def baixar_dfps(anos: Iterable[int]) -> Dict[int, Optional[Path]]:
    """Baixa os ZIPs em paralelo; devolve o caminho de cada ano (None se não existir)."""
    anos = list(anos)
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    sessao = requests.Session()
    with ThreadPoolExecutor(max_workers=max(len(anos), 1)) as executor:
        return dict(zip(anos, executor.map(lambda a: _baixar_zip(a, sessao), anos)))


def _ler_csv(arquivo_zip: zipfile.ZipFile, trecho: str, cnpjs: set) -> Optional[pd.DataFrame]:
    nome = next((n for n in arquivo_zip.namelist() if trecho in n.lower() and n.lower().endswith(".csv")), None)
    if nome is None:
        return None
    with arquivo_zip.open(nome) as arquivo:
        df = pd.read_csv(
            arquivo,
            sep=";",
            encoding="latin1",
            usecols=lambda c: c in COLUNAS,
            dtype={"CD_CONTA": str, "CNPJ_CIA": str},
        )
    df["CNPJ_CIA"] = df["CNPJ_CIA"].map(normalizar_cnpj)
    return df[df["CNPJ_CIA"].isin(cnpjs)]


def ler_dre_e_bpp(caminho: Path, cnpjs: set) -> Tuple[Optional[pd.DataFrame], Optional[pd.DataFrame]]:
    """DRE e balanço passivo consolidados, só das companhias pedidas."""
    with zipfile.ZipFile(caminho) as z:
        return _ler_csv(z, "dre_con", cnpjs), _ler_csv(z, "bpp_con", cnpjs)
