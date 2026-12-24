import pytest
from fastapi.testclient import TestClient

from config import TICKER_TO_CNPJ
from main import app
from utils import normalize_cnpj

api = TestClient(app)


def financials(ticker):
    resposta = api.get(f"/financials/{normalize_cnpj(TICKER_TO_CNPJ[ticker])}")
    assert resposta.status_code == 200
    return {linha["Ano"]: linha for linha in resposta.json()}


@pytest.mark.parametrize(
    "ticker, roe",
    [("PETR4", 32.74), ("VALE3", 20.45), ("ITUB4", 17.02), ("WEGE3", 32.86), ("BBSE3", 80.96)],
)
def test_roe_de_2023(ticker, roe):
    assert financials(ticker)["2023"]["ROE"] == roe


def test_roe_nao_se_confunde_com_margem_liquida():
    petrobras = financials("PETR4")["2023"]

    assert petrobras["Margem_Liquida"] == 24.45
    assert petrobras["Lucro_Liquido"] == "R$ 125.166.000,00"


def test_dre_detalhada_usa_o_lucro_depois_dos_impostos():
    linhas = api.get(f"/dre_detalhado/{normalize_cnpj(TICKER_TO_CNPJ['PETR4'])}").json()
    petrobras = {linha["ano"]: linha for linha in linhas}[2023]

    assert petrobras["lucro_liquido"] == "R$ 125.166.000,00"
