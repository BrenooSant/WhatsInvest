"""API do WhatsInvest: monta a aplicação e registra os módulos."""

import logging
import os
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware

from shared import config, erros  # config primeiro: carrega o .env
from modules.calculadora.rotas import rotas as calculadora
from modules.demonstrativos.rotas import rotas as demonstrativos
from modules.demonstrativos.servico import base
from modules.empresas.rotas import rotas as empresas
from modules.empresas.servico import cotacoes
from modules.health.rotas import rotas as health

logging.basicConfig(level=os.getenv("LOG_LEVEL", "INFO"), format="%(asctime)s %(name)s %(levelname)s %(message)s")


@asynccontextmanager
async def lifespan(_: FastAPI):
    base.iniciar()
    cotacoes.iniciar()
    yield


def criar_app() -> FastAPI:
    app = FastAPI(title="WhatsInvest API", version="3.0.0", lifespan=lifespan)
    app.add_middleware(GZipMiddleware, minimum_size=1000)
    app.add_middleware(CORSMiddleware, allow_origins=config.CORS_ORIGINS, allow_methods=["GET"], allow_headers=["*"])
    erros.registrar(app)
    for rotas in (health, empresas, demonstrativos, calculadora):
        app.include_router(rotas)
    return app


app = criar_app()
