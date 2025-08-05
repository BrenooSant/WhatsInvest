# cvm_scraper.py
import requests
import zipfile
import io
import os
import pandas as pd
from fastapi import HTTPException
from config import TEMP_DIR
from utils import normalize_cnpj

def download_and_extract(url: str, extract_to: str):
    print(f"Baixando arquivo de {url}")
    try:
        response = requests.get(url, timeout=15)
        response.raise_for_status()
        with zipfile.ZipFile(io.BytesIO(response.content)) as z:
            z.extractall(extract_to)
        print(f"Arquivos extraídos em {extract_to}")
        return os.listdir(extract_to)
    except Exception as e:
        print(f"Erro ao baixar/extrair {url}: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Erro ao baixar arquivos: {str(e)}")

def find_csv_files(extract_to: str, year: str):
    dre_file = None
    bpa_file = None
    dfc_file = None
    for file_name in os.listdir(extract_to):
        file_lower = file_name.lower()
        if 'dre_con' in file_lower and year in file_lower and file_lower.endswith('.csv'):
            dre_file = os.path.join(extract_to, file_name)
        if 'bpa_con' in file_lower and year in file_lower and file_lower.endswith('.csv'):
            bpa_file = os.path.join(extract_to, file_name)
        if 'dfc_mi_con' in file_lower and year in file_lower and file_lower.endswith('.csv'):  # ✅ corrigido
            dfc_file = os.path.join(extract_to, file_name)
    print(f"Arquivos encontrados: DRE={dre_file}, BPA={bpa_file}, DFC={dfc_file}")
    return dre_file, bpa_file, dfc_file


def load_csv_data(dre_file: str, bpa_file: str, dfc_file: str = None):
    dfs = {}
    if dre_file:
        dfs['dre'] = pd.read_csv(dre_file, sep=';', encoding='latin1')
        dfs['dre']['CNPJ_CIA'] = dfs['dre']['CNPJ_CIA'].apply(normalize_cnpj)
    if bpa_file:
        dfs['bpa'] = pd.read_csv(bpa_file, sep=';', encoding='latin1')
        dfs['bpa']['CNPJ_CIA'] = dfs['bpa']['CNPJ_CIA'].apply(normalize_cnpj)
    if dfc_file:
        try:
            dfs['dfc'] = pd.read_csv(dfc_file, sep=';', encoding='latin1')
        except Exception:
            dfs['dfc'] = pd.read_csv(dfc_file, sep=',', encoding='utf-8')
        dfs['dfc']['CNPJ_CIA'] = dfs['dfc']['CNPJ_CIA'].apply(normalize_cnpj)
    return dfs.get('dre'), dfs.get('bpa'), dfs.get('dfc')

def load_bpp_data(bpp_file: str) -> pd.DataFrame:
    df = pd.read_csv(bpp_file, sep=';', encoding='latin1')
    df['CNPJ_CIA'] = df['CNPJ_CIA'].apply(normalize_cnpj)
    return df

def get_bpp_df_by_cnpj(cnpj: str, ano: int) -> pd.DataFrame:
    pasta_ano = os.path.join(TEMP_DIR, str(ano))
    if not os.path.exists(pasta_ano):
        raise HTTPException(status_code=404, detail=f"Dados não encontrados para o ano {ano}")

    # Procura o arquivo correto do BPP
    bpp_file = None
    for file_name in os.listdir(pasta_ano):
        if 'bpp_con' in file_name.lower() and file_name.endswith('.csv'):
            bpp_file = os.path.join(pasta_ano, file_name)
            break

    if not bpp_file:
        raise HTTPException(status_code=404, detail=f"Arquivo BPP não encontrado para {ano}")

    bpp_df = load_bpp_data(bpp_file)
    bpp_df_filtrado = bpp_df[bpp_df['CNPJ_CIA'] == normalize_cnpj(cnpj)]

    if bpp_df_filtrado.empty:
        raise HTTPException(status_code=404, detail=f"CNPJ {cnpj} não encontrado no arquivo BPP {ano}")

    return bpp_df_filtrado

