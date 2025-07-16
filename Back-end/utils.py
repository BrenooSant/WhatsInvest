# utils.py
import os
import shutil
from fastapi import HTTPException

def normalize_cnpj(cnpj: str) -> str:
    return ''.join(filter(str.isdigit, cnpj))

def format_currency(value: float) -> str:
    if value == 0:
        return "N/A"
    return f"R$ {value:,.2f}".replace(",", "v").replace(".", ",").replace("v", ".")

def setup_temp_dir(temp_dir: str):
    os.makedirs(temp_dir, exist_ok=True)

def cleanup_temp_dir(temp_dir: str):
    if os.path.exists(temp_dir):
        shutil.rmtree(temp_dir, ignore_errors=True)

def raise_not_found(detail: str):
    raise HTTPException(status_code=404, detail=detail)