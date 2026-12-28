"""Erro de validação com a mensagem pronta para cada campo da tela.

A API responde 422 com ``{"erros": {"campo": "mensagem"}}``; a tela só mostra
a mensagem embaixo do campo, sem decidir nada.
"""

from typing import Dict

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse


class DadosInvalidos(Exception):
    def __init__(self, erros: Dict[str, str]):
        super().__init__(erros)
        self.erros = erros


def registrar(app: FastAPI) -> None:
    @app.exception_handler(DadosInvalidos)
    async def _dados_invalidos(_: Request, erro: DadosInvalidos):
        return JSONResponse(status_code=422, content={"erros": erro.erros})
