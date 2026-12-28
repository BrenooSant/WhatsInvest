from datetime import date

import pytest

from modules.empresas import regras
from shared.erros import DadosInvalidos

EMPRESAS = [
    {"ticker": "PETR4", "nome": "Petróleo Brasileiro", "setor": "Energia", "valorMercado": 500, "dy": 12, "variacao": 1.0, "volume": 1e6},
    {"ticker": "VALE3", "nome": "Vale", "setor": "Materiais Básicos", "valorMercado": 200, "dy": None, "variacao": -2.0, "volume": 1e6},
    {"ticker": "WEGE3", "nome": "WEG", "setor": "Bens Industriais", "valorMercado": 190, "dy": 1, "variacao": 0.5, "volume": 50},
    {"ticker": "PRIO3", "nome": "Prio", "setor": "Energia", "valorMercado": None, "dy": 3, "variacao": 3.0, "volume": 1e6},
]


def test_busca_ignora_acento_e_caixa_e_poe_quem_comeca_pelo_termo_primeiro():
    assert [e["ticker"] for e in regras.buscar(EMPRESAS, "petroleo")] == ["PETR4"]
    assert regras.buscar(EMPRESAS, "pr")[0]["ticker"] == "PRIO3"


@pytest.mark.parametrize("texto", ["a", " b "])
def test_busca_de_uma_letra_e_recusada_com_mensagem_para_o_campo(texto):
    with pytest.raises(DadosInvalidos) as erro:
        regras.ler_busca(texto)
    assert erro.value.erros == {"busca": "Digite ao menos 2 letras."}


def test_busca_vazia_e_sem_busca():
    assert regras.ler_busca("   ") is None


def test_ordem_poe_quem_nao_tem_valor_no_fim_nas_duas_direcoes():
    desc = regras.ordenar(EMPRESAS, "valorMercado", "desc")
    asc = regras.ordenar(EMPRESAS, "valorMercado", "asc")
    assert [e["ticker"] for e in desc] == ["PETR4", "VALE3", "WEGE3", "PRIO3"]
    assert [e["ticker"] for e in asc] == ["WEGE3", "VALE3", "PETR4", "PRIO3"]


def test_direcao_padrao_depende_da_ordem():
    assert regras.ler_direcao(None, "ticker") == "asc"
    assert regras.ler_direcao(None, "dy") == "desc"


def test_parametros_invalidos_viram_erro_de_campo():
    for funcao, args, campo in [
        (regras.ler_ordem, ("xpto",), "ordem"),
        (regras.ler_direcao, ("cima", "dy"), "direcao"),
        (regras.ler_pagina, ("0",), "pagina"),
        (regras.ler_por_pagina, ("500",), "por_pagina"),
        (regras.ler_setor, ("Nada", ["Energia"]), "setor"),
        (regras.ler_periodo, ("2Y",), "periodo"),
    ]:
        with pytest.raises(DadosInvalidos) as erro:
            funcao(*args)
        assert campo in erro.value.erros


def test_pagina_alem_do_fim_volta_para_a_ultima():
    itens, pagina, total = regras.paginar(list(range(50)), 9, 24)
    assert (pagina, total, itens) == (3, 3, [48, 49])


@pytest.mark.parametrize(
    "atual, total, esperado",
    [(1, 5, [1, 2, 3, 4, 5]), (1, 11, [1, 2, None, 11]), (6, 11, [1, None, 5, 6, 7, None, 11]), (11, 11, [1, None, 10, 11])],
)
def test_paginas_visiveis(atual, total, esperado):
    assert regras.paginas_visiveis(atual, total) == esperado


def test_dividend_yield_conta_so_data_com_dos_ultimos_12_meses():
    proventos = [
        {"valor": 1.0, "dataCom": "2026-06-01"},
        {"valor": 0.5, "dataCom": None, "pagamento": "2026-03-01"},
        {"valor": 9.0, "dataCom": "2025-01-01"},  # mais de um ano
        {"valor": 9.0, "dataCom": "2027-01-01"},  # futuro
    ]
    assert regras.dividend_yield(proventos, 10, hoje=date(2026, 12, 28)) == 15.0
    assert regras.dividend_yield(proventos, None) is None


def test_rentabilidade():
    historico = [
        {"data": "2025-12-30", "fechamento": 10},
        {"data": "2026-09-28", "fechamento": 20},
        {"data": "2026-12-28", "fechamento": 30},
    ]
    r = regras.rentabilidade(historico)
    assert r["12M"] == 200.0
    assert r["3M"] == 50.0
    assert r["Ano"] == 200.0
    assert r["1M"] == 50.0


def test_destaques_ignoram_pouco_volume_e_dy_extraordinario():
    empresas = EMPRESAS + [{"ticker": "XXXX3", "variacao": 50, "volume": 10, "dy": 90, "valorMercado": 1}]
    d = regras.destaques(empresas, quantidade=2)
    assert [e["ticker"] for e in d["altas"]] == ["PRIO3", "PETR4"]
    assert [e["ticker"] for e in d["baixas"]] == ["VALE3", "PETR4"]
    assert [e["ticker"] for e in d["dividendos"]] == ["PETR4", "PRIO3"]
