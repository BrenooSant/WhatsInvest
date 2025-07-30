# utils.py
import os
import shutil
from typing import List
from fastapi import HTTPException
import pandas as pd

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

# utils.py ou dentro de data_processor.py se preferir
def buscar_valor(dfs, conta: str, ano: int) -> float:
    """
    Busca o valor de uma conta (por nome exato) no BPA para um ano específico.
    """
    for df in dfs:
        if "DS_CONTA" in df.columns and "DT_FIM_EXERC" in df.columns:
            df['DT_FIM_EXERC'] = pd.to_datetime(df['DT_FIM_EXERC'], errors='coerce')
            df['ANO_EXERC'] = df['DT_FIM_EXERC'].dt.year
            df_ano = df[df['ANO_EXERC'] == ano]

            linha = df_ano[df_ano["DS_CONTA"].str.upper() == conta.upper()]
            if not linha.empty:
                valor = linha["VL_CONTA"].values[0]
                try:
                    return float(valor)
                except:
                    print(f"Erro ao converter valor: {valor}")
                    return 0.0
    print(f"Conta '{conta}' não encontrada para o ano {ano}.")
    return 0.0



