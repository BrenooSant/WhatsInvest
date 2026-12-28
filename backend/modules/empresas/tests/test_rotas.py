"""As rotas devolvem a tela pronta. Sem rede: o cache é preenchido aqui."""

import time

import pytest
from fastapi.testclient import TestClient

from app.main import criar_app
from modules.empresas.servico import cotacoes


def _empresa(ticker, nome, setor, valor, variacao, preco=10.0):
    return {
        "ticker": ticker, "nome": nome, "logo": None, "setor": setor, "preco": preco, "variacao": variacao,
        "volume": 1e6, "valorMercado": valor, "pl": 5.0, "pvp": 1.0, "roe": 20.0, "proventos": [], "cnpj": "x",
    }


@pytest.fixture
def api(monkeypatch):
    lista = {
        e["ticker"]: e
        for e in [
            _empresa("PETR4", "Petróleo Brasileiro", "Energia", 5e11, 0.68, preco=41.32),
            _empresa("VALE3", "Vale", "Materiais Básicos", 2e11, -0.45),
            _empresa("WEGE3", "WEG", "Bens Industriais", 1.9e11, 0.02),
        ]
    }
    monkeypatch.setattr(cotacoes, "_lista", lista)
    monkeypatch.setattr(cotacoes, "_lista_em", time.time())
    monkeypatch.setattr(cotacoes, "cnpj_de", lambda t: "33.000.167/0001-01" if t.upper() in lista else None)
    cotacoes._lista_pronta.set()
    detalhe = {**lista["PETR4"], "historico": [{"data": "2026-12-01", "fechamento": 40.0}, {"data": "2026-12-28", "fechamento": 41.32}],
               "min52": 29.53, "max52": 59.79, "atualizadoEm": "2026-12-28T17:01:00.000Z"}
    monkeypatch.setattr(cotacoes, "_detalhes", {"PETR4": (time.time(), detalhe)})
    return TestClient(criar_app())


def test_lista_vem_ordenada_paginada_e_formatada(api):
    r = api.get("/empresas", params={"por_pagina": 2})
    corpo = r.json()
    assert r.status_code == 200
    assert [i["ticker"] for i in corpo["itens"]] == ["PETR4", "VALE3"]
    assert corpo["itens"][0]["preco"] == "R$ 41,32"
    assert corpo["itens"][0]["valorMercado"] == "R$ 500,00 bi"
    assert corpo["itens"][1]["variacao"] == {"texto": "0,45%", "tendencia": "queda"}
    assert corpo["paginacao"]["faixa"] == "1–2 de 3"
    assert corpo["paginacao"]["proxima"] == 2
    assert corpo["filtros"]["setores"][0] == {"valor": "", "rotulo": "Todos os setores"}


def test_lista_filtra_por_setor_e_busca(api):
    corpo = api.get("/empresas", params={"setor": "Energia"}).json()
    assert [i["ticker"] for i in corpo["itens"]] == ["PETR4"]
    assert corpo["resultado"] == "1 empresa encontrada"
    vazio = api.get("/empresas", params={"busca": "zzz"}).json()
    assert vazio["itens"] == [] and vazio["vazio"]["titulo"] == "Nenhuma empresa encontrada"


def test_busca_curta_volta_422_com_mensagem_do_campo(api):
    r = api.get("/empresas", params={"busca": "p"})
    assert r.status_code == 422
    assert r.json() == {"erros": {"busca": "Digite ao menos 2 letras."}}


def test_inicio_e_sugestoes(api):
    inicio = api.get("/empresas/inicio").json()
    assert inicio["altas"][0]["ticker"] == "PETR4"
    assert inicio["selo"] == "3 empresas da B3 acompanhadas"
    assert [s["ticker"] for s in api.get("/empresas/sugestoes", params={"busca": "va"}).json()["itens"]] == ["VALE3"]


def test_detalhe_e_grafico(api):
    detalhe = api.get("/empresas/petr4").json()
    assert detalhe["cotacao"]["preco"] == "R$ 41,32"
    assert detalhe["faixa52"]["minimo"] == "R$ 29,53"
    assert detalhe["indicadores"][0] == {"rotulo": "P/L", "valor": "5,00", "dica": "Preço ÷ lucro por ação", "tendencia": None}
    grafico = api.get("/empresas/PETR4/cotacoes", params={"periodo": "1M"}).json()
    assert grafico["variacao"] == {"texto": "3,30%", "tendencia": "alta"}
    assert grafico["pontos"][-1] == {"valor": 41.32, "rotulo": "28/12", "dica": "28/12/2026", "valorTexto": "R$ 41,32"}
    assert grafico["eixoY"]["marcas"]


def test_ticker_desconhecido_e_404(api):
    assert api.get("/empresas/XXXX3").status_code == 404
