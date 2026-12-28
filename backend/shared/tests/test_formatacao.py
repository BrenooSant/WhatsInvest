import pytest

from shared import formatacao as fmt
from shared.graficos import eixo


@pytest.mark.parametrize(
    "valor, esperado",
    [(41.32, "R$ 41,32"), (1234567.891, "R$ 1.234.567,89"), (-5, "-R$ 5,00"), (None, "—"), (float("nan"), "—")],
)
def test_moeda(valor, esperado):
    assert fmt.moeda(valor) == esperado


@pytest.mark.parametrize(
    "valor, esperado",
    [(562921659459, "R$ 562,92 bi"), (1.5e12, "R$ 1,50 tri"), (-37e9, "-R$ 37,00 bi"), (2_500_000, "R$ 2,50 mi"), (999, "R$ 999,00")],
)
def test_moeda_compacta(valor, esperado):
    assert fmt.moeda_compacta(valor) == esperado


def test_percentual_com_sinal():
    assert fmt.percentual(1.2, sinal=True) == "+1,20%"
    assert fmt.percentual(-1.2, sinal=True) == "-1,20%"


def test_variacao_leva_a_tendencia_e_o_texto_sem_sinal():
    assert fmt.variacao(-0.54) == {"texto": "0,54%", "tendencia": "queda"}
    assert fmt.variacao(0) == {"texto": "0,00%", "tendencia": "neutra"}
    assert fmt.variacao(None) == {"texto": "—", "tendencia": None}


def test_datas():
    assert fmt.data("2026-12-21T03:00:00.000Z") == "21/12/2026"
    assert fmt.data_curta("2026-01-14") == "14/01"
    assert fmt.data_hora("2026-12-28T17:01:00.000Z") == "28/12/2026, 14:01"


def test_plural():
    assert fmt.plural(1, "empresa", "empresas") == "1 empresa"
    assert fmt.plural(1262, "empresa", "empresas") == "1.262 empresas"


def test_eixo_tem_marcas_redondas_que_cobrem_os_dados():
    marcas, dominio = eixo(29.5, 59.8, lambda v: f"{v:g}")
    valores = [m["valor"] for m in marcas]
    assert dominio[0] <= 29.5 and dominio[1] >= 59.8
    assert valores == sorted(valores) and len(valores) <= 6
    assert all(v % 5 == 0 for v in valores)


def test_eixo_com_zero():
    marcas, _ = eixo(10, 110, str, incluir_zero=True)
    assert marcas[0]["valor"] == 0


@pytest.mark.parametrize("valor, esperado", [(150000, "150 mil"), (2_500_000, "2,5 mi"), (0, "0"), (800, "800"), (1.5e9, "1,5 bi")])
def test_rotulo_de_eixo(valor, esperado):
    assert fmt.rotulo_de_eixo(valor) == esperado
