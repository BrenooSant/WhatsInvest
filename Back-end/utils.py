import os
import shutil
from typing import List, Optional
from fastapi import HTTPException
import pandas as pd

def normalize_cnpj(cnpj: str) -> str:
    """Remove caracteres não numéricos do CNPJ."""
    return ''.join(filter(str.isdigit, cnpj))

def format_currency(value: float) -> str:
    """Formata valor monetário no formato brasileiro."""
    if value == 0:
        return "00"
    return f"R$ {value:,.2f}".replace(",", "v").replace(".", ",").replace("v", ".")

def setup_temp_dir(temp_dir: str):
    """Cria diretório temporário, se não existir."""
    os.makedirs(temp_dir, exist_ok=True)

def cleanup_temp_dir(temp_dir: str):
    """Remove diretório temporário."""
    if os.path.exists(temp_dir):
        shutil.rmtree(temp_dir, ignore_errors=True)

def raise_not_found(detail: str):
    """Lança exceção HTTP 404."""
    raise HTTPException(status_code=404, detail=detail)

def buscar_valor(df: Optional[pd.DataFrame], termos: List[str], ano: int) -> float:
    if df is None or df.empty:
        print(f"DataFrame vazio ou None para o ano {ano}")
        return 0.0

    # Criar máscara para termos usando regex
    pattern = '|'.join(termos)
    mask = df['DS_CONTA'].str.lower().str.contains(pattern, na=False, regex=True)
    if 'DT_FIM_EXERC' in df.columns:
        df.loc[:, 'DT_FIM_EXERC'] = pd.to_datetime(df['DT_FIM_EXERC'], errors='coerce')
        linhas = df[mask & (df['DT_FIM_EXERC'].dt.year == ano)]
    else:
        linhas = df[mask]

    if not linhas.empty:
        try:
            valor = float(linhas['VL_CONTA'].iloc[0])
            print(f"Encontrado valor {valor} para termos {termos} no ano {ano}")
            return valor
        except Exception as e:
            print(f"Erro ao converter valor para termos {termos} no ano {ano}: {str(e)}")
            return 0.0
    
    print(f"Nenhum valor encontrado para termos {termos} no ano {ano}")
    return 0.0