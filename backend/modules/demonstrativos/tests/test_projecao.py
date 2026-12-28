from modules.demonstrativos.projecao import resultados

LINHAS = [
    {"Ano": "2024", "Receita": 490.83e9, "Lucro": 37.01e9, "ROE": 10.07, "Margem_Liquida": 7.54},
    {"Ano": "2025", "Receita": 497.55e9, "Lucro": -1e9, "ROE": None, "Margem_Liquida": None},
]


def test_tabela_vem_do_mais_recente_e_grafico_do_mais_antigo():
    r = resultados(LINHAS)
    assert [l["ano"] for l in r["tabela"]["linhas"]] == ["2025", "2024"]
    assert [p["rotulo"] for p in r["grafico"]["pontos"]] == ["2024", "2025"]
    assert r["tabela"]["linhas"][1]["receita"] == "R$ 490,83 bi"
    assert r["tabela"]["linhas"][0]["lucroTendencia"] == "queda"
    assert r["tabela"]["linhas"][0]["roe"] == "—"


def test_sem_dados_vem_a_mensagem_pronta():
    r = resultados([])
    assert r["tabela"] is None and r["vazio"]["titulo"] == "Sem demonstrativos para esta empresa"
