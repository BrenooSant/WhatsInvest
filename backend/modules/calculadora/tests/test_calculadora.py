from datetime import date

import pytest
from fastapi.testclient import TestClient

from app.main import criar_app
from modules.calculadora import regras
from shared.erros import DadosInvalidos


@pytest.mark.parametrize("texto, esperado", [("1000", 1000), ("1.000", 1000), ("1.234,56", 1234.56), ("1,5", 1.5), ("1.5", 1.5), ("", 0)])
def test_le_numero_como_foi_digitado(texto, esperado):
    assert regras.ler_numero(texto, "x", {}) == esperado


def test_texto_invalido_vira_erro_do_campo():
    with pytest.raises(DadosInvalidos) as erro:
        regras.juros_compostos("abc", "500", "-1", "mes", "10", "anos")
    assert erro.value.erros == {"inicial": "Digite só números.", "taxa": "Use um valor positivo."}


def test_juros_compostos():
    conta = regras.juros_compostos("1000", "500", "1", "mes", "10", "anos")
    assert conta["meses"] == 120
    assert round(conta["final"], 2) == 118319.73
    assert conta["investido"] == 61000


def test_taxa_zero_nao_divide_por_zero():
    assert regras.juros_compostos("100", "10", "0", "mes", "12", "meses")["final"] == 220


def test_taxa_anual_equivale_a_mensal_composta():
    anual = regras.juros_compostos("1000", "0", "12,6825", "ano", "1", "anos")["final"]
    assert round(anual, 0) == 1127


def test_aposentadoria():
    r = regras.aposentadoria("feminino", "1990-06-15", "10", "6", hoje=date(2026, 12, 28))
    assert r[1] == {"rotulo": "Falta para a idade", "valor": "25 anos e 6 meses"}
    assert r[3] == {"rotulo": "Falta de contribuição", "valor": "4 anos e 6 meses"}


def test_aposentadoria_valida_os_campos():
    with pytest.raises(DadosInvalidos) as erro:
        regras.aposentadoria("", "2100-01-01", "1", "12", hoje=date(2026, 12, 28))
    assert set(erro.value.erros) == {"genero", "nascimento", "meses"}


def test_rota_de_juros_devolve_textos_e_eixo():
    corpo = TestClient(criar_app()).get(
        "/calculadora/juros", params={"inicial": "1000", "aporte": "500", "taxa": "1", "tipo_taxa": "mes", "tempo": "10", "unidade": "anos"}
    ).json()
    assert corpo["resultados"][0] == {"rotulo": "Valor final", "valor": "R$ 118.319,73", "tendencia": "alta"}
    assert corpo["grafico"]["descricao"] == "120 meses de investimento"
    assert corpo["grafico"]["pontos"][-1]["rotulo"] == "10a"
