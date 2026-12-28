"""Contas da calculadora: juros compostos e tempo para a aposentadoria (INSS).

Os campos chegam como foram digitados; cada erro volta com a mensagem do campo.
"""

from __future__ import annotations

import re
from datetime import date
from typing import Dict, List, Optional

from shared.erros import DadosInvalidos

MAXIMO_DE_MESES = 100 * 12
# Regra geral do INSS depois da reforma de 2019.
REGRAS_INSS = {"masculino": {"idade": 65, "contribuicao": 20}, "feminino": {"idade": 62, "contribuicao": 15}}

_BRASILEIRO = re.compile(r"^-?(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d+)?$")
_SIMPLES = re.compile(r"^-?\d+(?:\.\d+)?$")


def ler_numero(valor: Optional[str], campo: str, erros: Dict[str, str], minimo: float = 0) -> float:
    """Aceita "1.234,56", "1234,56", "1234.56" e "1234". Vazio conta como zero."""
    texto = (valor or "").strip()
    if not texto:
        return 0.0
    if _BRASILEIRO.match(texto) and ("," in texto or "." in texto and len(texto.split(".")[-1]) == 3):
        numero = float(texto.replace(".", "").replace(",", "."))
    elif _SIMPLES.match(texto):
        numero = float(texto)
    else:
        erros[campo] = "Digite só números."
        return 0.0
    if numero < minimo:
        erros[campo] = "Use um valor positivo." if minimo == 0 else f"O mínimo é {minimo:g}."
    return numero


def montante(inicial: float, aporte: float, taxa_mes: float, meses: int) -> float:
    """Montante com aporte no fim de cada mês. Com taxa zero, é só a soma."""
    if taxa_mes == 0:
        return inicial + aporte * meses
    fator = (1 + taxa_mes) ** meses
    return inicial * fator + aporte * (fator - 1) / taxa_mes


def juros_compostos(inicial: str, aporte: str, taxa: str, tipo_taxa: str, tempo: str, unidade: str) -> dict:
    erros: Dict[str, str] = {}
    p = ler_numero(inicial, "inicial", erros)
    pmt = ler_numero(aporte, "aporte", erros)
    i = ler_numero(taxa, "taxa", erros) / 100
    t = ler_numero(tempo, "tempo", erros)
    if tipo_taxa not in ("mes", "ano"):
        erros["tipoTaxa"] = "Escolha ao mês ou ao ano."
    if unidade not in ("meses", "anos"):
        erros["unidade"] = "Escolha meses ou anos."
    meses = round(t * (12 if unidade == "anos" else 1))
    if "tempo" not in erros and meses > MAXIMO_DE_MESES:
        erros["tempo"] = "Use no máximo 100 anos."
    if erros:
        raise DadosInvalidos(erros)

    taxa_mes = i if tipo_taxa == "mes" else (1 + i) ** (1 / 12) - 1
    passo = 1 if meses <= 24 else 6 if meses <= 120 else 12
    marcos = list(range(0, meses + 1, passo))
    if marcos[-1] != meses:
        marcos.append(meses)
    final = montante(p, pmt, taxa_mes, meses)
    investido = p + pmt * meses
    return {
        "meses": meses,
        "final": final,
        "investido": investido,
        "juros": final - investido,
        "serie": [{"mes": m, "total": montante(p, pmt, taxa_mes, m), "investido": p + pmt * m} for m in marcos],
    }


def _anos_e_meses(meses: int) -> str:
    anos, resto = divmod(meses, 12)
    return f"{anos} {'ano' if anos == 1 else 'anos'} e {resto} {'mês' if resto == 1 else 'meses'}"


def aposentadoria(genero: Optional[str], nascimento: Optional[str], anos: Optional[str], meses: Optional[str], hoje: Optional[date] = None) -> List[dict]:
    hoje = hoje or date.today()
    erros: Dict[str, str] = {}
    if genero not in REGRAS_INSS:
        erros["genero"] = "Selecione o gênero."
    data_nascimento = None
    try:
        data_nascimento = date.fromisoformat((nascimento or "").strip())
    except ValueError:
        erros["nascimento"] = "Informe a data de nascimento."
    if data_nascimento and data_nascimento > hoje:
        erros["nascimento"] = "A data não pode ser no futuro."
    anos_contrib = ler_numero(anos, "anos", erros)
    meses_contrib = ler_numero(meses, "meses", erros)
    if "meses" not in erros and meses_contrib > 11:
        erros["meses"] = "Use de 0 a 11 meses."
    if erros:
        raise DadosInvalidos(erros)

    regra = REGRAS_INSS[genero]
    idade_meses = (hoje.year - data_nascimento.year) * 12 + (hoje.month - data_nascimento.month)
    if hoje.day < data_nascimento.day:
        idade_meses -= 1
    falta_idade = regra["idade"] * 12 - idade_meses
    falta_contrib = max(regra["contribuicao"] * 12 - int(anos_contrib * 12 + meses_contrib), 0)
    return [
        {"rotulo": "Idade mínima", "valor": f"{regra['idade']} anos"},
        {"rotulo": "Falta para a idade", "valor": "Idade mínima atingida" if falta_idade <= 0 else _anos_e_meses(falta_idade)},
        {"rotulo": "Contribuição mínima", "valor": f"{regra['contribuicao']} anos"},
        {"rotulo": "Falta de contribuição", "valor": "Tempo mínimo cumprido" if falta_contrib == 0 else _anos_e_meses(falta_contrib)},
    ]
