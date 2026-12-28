"""Configuração lida do ambiente (backend/.env)."""

import os
from pathlib import Path

from dotenv import load_dotenv

RAIZ = Path(__file__).resolve().parent.parent
load_dotenv(RAIZ / ".env")

CACHE_DIR = Path(os.getenv("CACHE_DIR", RAIZ / ".cache"))
CORS_ORIGINS = os.getenv("CORS_ORIGINS", "*").split(",")
