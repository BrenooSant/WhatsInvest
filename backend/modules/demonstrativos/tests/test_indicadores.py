from pathlib import Path

import pandas as pd
import pytest

from modules.demonstrativos.indicadores import (
    calcular_margem_liquida,
    calcular_roe,
    lucro_liquido,
    patrimonio_liquido,
)
from modules.demonstrativos.servico import find_csv_files, process_company_data
from modules.empresas.tickers import TICKER_TO_CNPJ

DADOS = Path(__file__).parent / "dados"
PETROBRAS = "33.000.167/0001-01"


@pytest.fixture(scope="module")
def dre():
    return pd.read_csv(DADOS / "dre_2023.csv", sep=";")


@pytest.fixture(scope="module")
def bpp():
    return pd.read_csv(DADOS / "bpp_2023.csv", sep=";")


@pytest.mark.parametrize(
    "cnpj, lucro, roe",
    [
        pytest.param(PETROBRAS, 125_166_000, 32.74, id="Petrobras"),
        pytest.param("33.592.510/0001-54", 40_554_000, 20.45, id="Vale"),
        pytest.param("60.872.504/0001-23", 33_877_000, 17.02, id="Itaú, com plano de contas de banco"),
        pytest.param("84.429.695/0001-11", 5_867_615, 32.86, id="WEG"),
        pytest.param("17.344.597/0001-94", 7_947_203, 80.96, id="BB Seguridade, com plano de seguradora"),
    ],
)
def test_lucro_e_roe_de_2023(dre, bpp, cnpj, lucro, roe):
    encontrado = lucro_liquido(dre[dre["CNPJ_CIA"] == cnpj])
    patrimonio = patrimonio_liquido(bpp[bpp["CNPJ_CIA"] == cnpj])

    assert encontrado == lucro
    assert calcular_roe(encontrado, patrimonio) == roe


def test_api_separa_roe_de_margem_liquida(dre, bpp):
    dados = process_company_data(PETROBRAS, 2023, dre, bpp)

    assert dados.ROE == 32.74
    assert dados.Margem_Liquida == 24.45
    assert dados.Lucro_Liquido == "R$ 125.166.000,00"


@pytest.mark.parametrize("patrimonio", [None, 0, -500])
def test_roe_sem_patrimonio_positivo_nao_existe(patrimonio):
    assert calcular_roe(-100, patrimonio) is None


def test_prejuizo_da_roe_negativo():
    assert calcular_roe(-50, 200) == -25.0


def test_margem_sem_receita_nao_existe():
    assert calcular_margem_liquida(100, 0) is None


def test_patrimonio_vem_do_balanco_passivo(tmp_path):
    for nome in ("BPA_con", "BPP_con", "DRE_con"):
        (tmp_path / f"dfp_cia_aberta_{nome}_2023.csv").touch()

    dre_file, bpp_file = find_csv_files(str(tmp_path), "2023")

    assert dre_file.endswith("DRE_con_2023.csv")
    assert bpp_file.endswith("BPP_con_2023.csv")


@pytest.mark.parametrize("ticker", ["PETR4", "VALE3", "ITUB4", "BPAC11", "BPAN4"])
def test_ticker_mapeado(ticker):
    assert ticker in TICKER_TO_CNPJ
