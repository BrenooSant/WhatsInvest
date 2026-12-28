"""Resultados anuais no formato da tela: tabela (do mais recente) e gráfico (do mais antigo)."""

from typing import List

from shared import formatacao as fmt
from shared.graficos import eixo


def resultados(linhas: List[dict]) -> dict:
    cabecalho = {
        "titulo": "Resultados anuais",
        "descricao": "Demonstrações financeiras padronizadas (DFP) entregues à CVM, consolidadas",
    }
    if not linhas:
        return {
            **cabecalho,
            "vazio": {
                "titulo": "Sem demonstrativos para esta empresa",
                "descricao": "Algumas companhias (bancos estrangeiros, BDRs e empresas recém-listadas) "
                "não entregam a DFP consolidada no formato padrão.",
            },
            "tabela": None,
            "grafico": None,
        }

    em_bilhoes = lambda v: None if v is None else round(v / 1e9, 2)  # noqa: E731
    valores = [em_bilhoes(l.get(c)) for l in linhas for c in ("Receita", "Lucro") if l.get(c) is not None]
    roes = [l["ROE"] for l in linhas if l.get("ROE") is not None]
    marcas_valor, dominio_valor = eixo(min(valores, default=None), max(valores, default=None), lambda v: f"{fmt.numero(v, 0)} bi", incluir_zero=True)
    marcas_pct, dominio_pct = eixo(min(roes, default=None), max(roes, default=None), lambda v: f"{fmt.numero(v, 0)}%", incluir_zero=True)

    return {
        **cabecalho,
        "vazio": None,
        "tabela": {
            "colunas": [
                {"campo": "ano", "rotulo": "Ano"},
                {"campo": "receita", "rotulo": "Receita"},
                {"campo": "lucro", "rotulo": "Lucro"},
                {"campo": "margem", "rotulo": "Margem", "dica": "Margem líquida"},
                {"campo": "roe", "rotulo": "ROE"},
            ],
            "linhas": [
                {
                    "ano": l["Ano"],
                    "receita": fmt.moeda_compacta(l.get("Receita")),
                    "lucro": fmt.moeda_compacta(l.get("Lucro")),
                    "lucroTendencia": "queda" if (l.get("Lucro") or 0) < 0 else None,
                    "margem": fmt.percentual(l.get("Margem_Liquida")),
                    "roe": fmt.percentual(l.get("ROE")),
                }
                for l in reversed(linhas)
            ],
        },
        "grafico": {
            "series": [
                {"campo": "receita", "rotulo": "Receita", "tipo": "barra", "cor": "azul", "eixo": "valor"},
                {"campo": "lucro", "rotulo": "Lucro líquido", "tipo": "barra", "cor": "marca", "eixo": "valor"},
                {"campo": "roe", "rotulo": "ROE", "tipo": "linha", "cor": "alerta", "eixo": "percentual"},
            ],
            "pontos": [
                {
                    "rotulo": l["Ano"],
                    "receita": em_bilhoes(l.get("Receita")),
                    "lucro": em_bilhoes(l.get("Lucro")),
                    "roe": l.get("ROE"),
                    "textos": {
                        "receita": fmt.moeda_compacta(l.get("Receita")),
                        "lucro": fmt.moeda_compacta(l.get("Lucro")),
                        "roe": fmt.percentual(l.get("ROE")),
                    },
                }
                for l in linhas
            ],
            "eixos": {
                "valor": {"marcas": marcas_valor, "dominio": dominio_valor},
                "percentual": {"marcas": marcas_pct, "dominio": dominio_pct},
            },
        },
    }
