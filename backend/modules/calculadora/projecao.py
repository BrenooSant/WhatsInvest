"""Resultados da calculadora com os textos e os eixos prontos."""

from shared import formatacao as fmt
from shared.graficos import eixo

OBSERVACAO_JUROS = "O resultado é recalculado enquanto você digita. Não considera impostos nem inflação."
EXPLICACAO_APOSENTADORIA = {
    "titulo": "Como calculamos",
    "texto": "Usamos a regra geral do INSS após a reforma de 2019: 65 anos de idade e 20 de contribuição para homens, "
    "62 anos e 15 de contribuição para mulheres. Regras de transição, aposentadorias especiais e o valor do "
    "benefício não entram na conta.",
}


def opcoes() -> dict:
    return {
        "juros": {
            "rotulo": "Juros compostos",
            "campos": {
                "inicial": {"rotulo": "Valor inicial", "sufixo": "R$"},
                "aporte": {"rotulo": "Aporte mensal", "sufixo": "R$"},
                "taxa": {"rotulo": "Taxa de juros", "sufixo": "%"},
                "tempo": {"rotulo": "Período"},
            },
            "tiposTaxa": [{"valor": "mes", "rotulo": "ao mês"}, {"valor": "ano", "rotulo": "ao ano"}],
            "unidades": [{"valor": "meses", "rotulo": "meses"}, {"valor": "anos", "rotulo": "anos"}],
            "padrao": {"inicial": "1000", "aporte": "500", "taxa": "1", "tipoTaxa": "mes", "tempo": "10", "unidade": "anos"},
            "observacao": OBSERVACAO_JUROS,
        },
        "aposentadoria": {
            "rotulo": "Aposentadoria",
            "generos": [
                {"valor": "", "rotulo": "Selecione"},
                {"valor": "masculino", "rotulo": "Masculino"},
                {"valor": "feminino", "rotulo": "Feminino"},
            ],
            "vazio": [
                {"rotulo": r, "valor": fmt.VAZIO}
                for r in ("Idade mínima", "Falta para a idade", "Contribuição mínima", "Falta de contribuição")
            ],
            "explicacao": EXPLICACAO_APOSENTADORIA,
        },
    }


def _rotulo_mes(mes: int, total: int) -> str:
    if total <= 24:
        return f"{mes}m"
    anos = mes / 12
    return f"{fmt.numero(anos, 0 if anos.is_integer() else 1)}a"


def juros(conta: dict) -> dict:
    total = conta["meses"]
    valores = [p["total"] for p in conta["serie"]] + [p["investido"] for p in conta["serie"]]
    marcas, dominio = eixo(min(valores), max(valores), fmt.rotulo_de_eixo, incluir_zero=True)
    return {
        "resultados": [
            {"rotulo": "Valor final", "valor": fmt.moeda(conta["final"]), "tendencia": "alta"},
            {"rotulo": "Total investido", "valor": fmt.moeda(conta["investido"]), "tendencia": None},
            {"rotulo": "Juros ganhos", "valor": fmt.moeda(conta["juros"]), "tendencia": None},
        ],
        "grafico": {
            "titulo": "Evolução do patrimônio",
            "descricao": fmt.plural(total, "mês de investimento", "meses de investimento"),
            "series": [
                {"campo": "total", "rotulo": "Patrimônio", "cor": "marca", "tracejado": False},
                {"campo": "investido", "rotulo": "Investido", "cor": "azul", "tracejado": True},
            ],
            "pontos": [
                {
                    "rotulo": _rotulo_mes(p["mes"], total),
                    "dica": f"Mês {p['mes']}",
                    "total": round(p["total"], 2),
                    "investido": round(p["investido"], 2),
                    "textos": {"total": fmt.moeda(p["total"]), "investido": fmt.moeda(p["investido"])},
                }
                for p in conta["serie"]
            ],
            "eixoY": {"marcas": marcas, "dominio": dominio},
        },
    }


def aposentadoria(resultados: list) -> dict:
    return {"resultados": resultados, "explicacao": EXPLICACAO_APOSENTADORIA}
