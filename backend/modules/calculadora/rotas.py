"""Rotas da calculadora. Os campos vão como foram digitados."""

from typing import Optional

from fastapi import APIRouter

from modules.calculadora import projecao, regras

rotas = APIRouter(prefix="/calculadora", tags=["calculadora"])


@rotas.get("/opcoes")
def opcoes():
    """Rótulos, opções e valores iniciais dos formulários."""
    return projecao.opcoes()


@rotas.get("/juros")
def juros(
    inicial: Optional[str] = None,
    aporte: Optional[str] = None,
    taxa: Optional[str] = None,
    tipo_taxa: str = "mes",
    tempo: Optional[str] = None,
    unidade: str = "anos",
):
    return projecao.juros(regras.juros_compostos(inicial, aporte, taxa, tipo_taxa, tempo, unidade))


@rotas.get("/aposentadoria")
def aposentadoria(
    genero: Optional[str] = None,
    nascimento: Optional[str] = None,
    anos: Optional[str] = None,
    meses: Optional[str] = None,
):
    return projecao.aposentadoria(regras.aposentadoria(genero, nascimento, anos, meses))
