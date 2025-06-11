from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import List, Optional
import pandas as pd
import requests
import zipfile
import io
import os
from fastapi.middleware.cors import CORSMiddleware
import shutil
from datetime import datetime
import json

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

with open("cnpjs.json", "r", encoding="utf-8") as f:
    TICKER_TO_CNPJ = json.load(f)

CVM_URLS = [
    ("https://dados.cvm.gov.br/dados/CIA_ABERTA/DOC/DFP/DADOS/dfp_cia_aberta_2021.zip", 2021),
    ("https://dados.cvm.gov.br/dados/CIA_ABERTA/DOC/DFP/DADOS/dfp_cia_aberta_2022.zip", 2022),
    ("https://dados.cvm.gov.br/dados/CIA_ABERTA/DOC/DFP/DADOS/dfp_cia_aberta_2023.zip", 2023),
    ("https://dados.cvm.gov.br/dados/CIA_ABERTA/DOC/DFP/DADOS/dfp_cia_aberta_2024.zip", 2024),
]

TEMP_DIR = "temp_cvm_files"

class FinancialData(BaseModel):
    Ano: str
    Receita_Liquida: str
    Lucro_Liquido: str
    ROE: float

def normalize_cnpj(cnpj: str) -> str:
    return ''.join(filter(str.isdigit, cnpj))

def format_currency(value: float) -> str:
    return f"R$ {value:,.2f}".replace(",", "v").replace(".", ",").replace("v", ".")

def download_and_extract(url: str, extract_to: str):
    print(f"Baixando arquivo de {url}")
    try:
        response = requests.get(url, timeout=15)
        response.raise_for_status()
        with zipfile.ZipFile(io.BytesIO(response.content)) as z:
            z.extractall(extract_to)
        print(f"Arquivos extraídos em {extract_to}")
        extracted_files = os.listdir(extract_to)
        print(f"Arquivos no diretório {extract_to}: {extracted_files}")
    except Exception as e:
        print(f"Erro ao baixar/extrair {url}: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Erro ao baixar arquivos: {str(e)}")

def find_csv_files(extract_to: str, year: str):
    """Busca arquivos CSV correspondentes a DRE e BPA no diretório extraído."""
    dre_file = None
    bpa_file = None
    for file_name in os.listdir(extract_to):
        file_lower = file_name.lower()
        if 'dre_con' in file_lower and year in file_lower and file_lower.endswith('.csv'):
            dre_file = os.path.join(extract_to, file_name)
        if 'bpa_con' in file_lower and year in file_lower and file_lower.endswith('.csv'):
            bpa_file = os.path.join(extract_to, file_name)
    print(f"Arquivos encontrados: DRE={dre_file}, BPA={bpa_file}")
    return dre_file, bpa_file

def process_company_data(cnpj: str, year: int, dre_df: pd.DataFrame, bpa_df: pd.DataFrame) -> Optional[FinancialData]:
    try:
        # Filtrar dados pelo CNPJ
        dre_company = dre_df[dre_df['CNPJ_CIA'] == cnpj]
        bpa_company = bpa_df[bpa_df['CNPJ_CIA'] == cnpj]
        print(f"CNPJ buscado: {cnpj}")
        print(f"DRE rows: {len(dre_company)}, BPA rows: {len(bpa_company)}")

        if dre_company.empty or bpa_company.empty:
            print(f"Nenhum dado encontrado para CNPJ {cnpj} no ano {year}")
            return None

        # Priorizar o registro mais recente (ORDEM_EXERC = 'ÚLTIMO' se disponível)
        if 'ORDEM_EXERC' in dre_company.columns and 'ORDEM_EXERC' in bpa_company.columns:
            dre_company = dre_company[dre_company['ORDEM_EXERC'] == 'ÚLTIMO']
            bpa_company = bpa_company[bpa_company['ORDEM_EXERC'] == 'ÚLTIMO']
            print(f"Filtrado por ORDEM_EXERC='ÚLTIMO': DRE rows={len(dre_company)}, BPA rows={len(bpa_company)}")

        # Buscar linhas relevantes
        receita_row = dre_company[dre_company['DS_CONTA'].str.contains("receita", case=False, na=False)]
        lucro_row = dre_company[dre_company['DS_CONTA'].str.contains("lucro", case=False, na=False)]
        pl_row = bpa_company[bpa_company['DS_CONTA'].str.contains("patrimônio", case=False, na=False)]
        print(f"Receita rows: {len(receita_row)}, Lucro rows: {len(lucro_row)}, PL rows: {len(pl_row)}")

        # Se houver múltiplas linhas, pegar a primeira (mais recente ou consolidada)
        receita = receita_row['VL_CONTA'].iloc[0] if not receita_row.empty else 0
        lucro = lucro_row['VL_CONTA'].iloc[0] if not lucro_row.empty else 0
        pl = pl_row['VL_CONTA'].iloc[0] if not pl_row.empty else 1

        roe = (lucro / receita) * 1000 if pl != 0 else 0

        return FinancialData(
            Ano=str(year),
            Receita_Liquida=format_currency(receita),
            Lucro_Liquido=format_currency(lucro),
            ROE=round(roe, 2))
    except Exception as e:
        print(f"Erro ao processar dados para {cnpj} no ano {year}: {str(e)}")
        return None

@app.get("/health")
async def health_check():
    return {
        "status": "saudável",
        "tickers_loaded": len(TICKER_TO_CNPJ),
        "api": "Empresas API",
        "version": "1.0.0"
    }

@app.get("/ticker/{ticker}/cnpj")
async def get_cnpj(ticker: str):
    ticker_upper = ticker.upper()
    if ticker_upper not in TICKER_TO_CNPJ:
        print(f"Ticker {ticker_upper} não encontrado no dicionário")
        raise HTTPException(status_code=404, detail=f"Ticker {ticker} não encontrado")
    return {"ticker": ticker_upper, "cnpj": TICKER_TO_CNPJ[ticker_upper]}

CACHE_FINANCIALS = {}

@app.get("/financials/{cnpj}")
async def get_financials(cnpj: str):
    normalized_cnpj = normalize_cnpj(cnpj)
    print(f"Buscando dados financeiros para CNPJ: {normalized_cnpj}")

    # Verifica se já está no cache e retorna imediatamente
    if normalized_cnpj in CACHE_FINANCIALS:
        print(f"Retornando dados financeiros de {normalized_cnpj} do cache")
        return CACHE_FINANCIALS[normalized_cnpj]

    if normalized_cnpj not in [normalize_cnpj(c) for c in TICKER_TO_CNPJ.values()]:
        print(f"CNPJ {normalized_cnpj} não encontrado na base")
        raise HTTPException(status_code=404, detail="CNPJ não encontrado na base")

    os.makedirs(TEMP_DIR, exist_ok=True)
    financials = []

    for url, _ in CVM_URLS:
        year = url.split('_')[-2]  # Extrai o ano da URL (ex: '2023' de dfp_cia_aberta_2023.zip)
        print(f"Processando URL: {url} (Ano: {year})")
        download_and_extract(url, TEMP_DIR)

        try:
            dre_file, bpa_file = find_csv_files(TEMP_DIR, year)

            if not dre_file or not bpa_file:
                print(f"Arquivos DRE ou BPA não encontrados para o ano {year}")
                continue

            dre_df = pd.read_csv(dre_file, sep=';', encoding='latin1')
            bpa_df = pd.read_csv(bpa_file, sep=';', encoding='latin1')
            print(f"Colunas DRE: {dre_df.columns.tolist()}")
            print(f"Colunas BPA: {bpa_df.columns.tolist()}")

            dre_df['CNPJ_CIA'] = dre_df['CNPJ_CIA'].apply(normalize_cnpj)
            bpa_df['CNPJ_CIA'] = bpa_df['CNPJ_CIA'].apply(normalize_cnpj)

            if 'DT_FIM_EXERC' in dre_df.columns and 'DT_FIM_EXERC' in bpa_df.columns:
                dre_df['DT_FIM_EXERC'] = pd.to_datetime(dre_df['DT_FIM_EXERC'], errors='coerce')
                bpa_df['DT_FIM_EXERC'] = pd.to_datetime(bpa_df['DT_FIM_EXERC'], errors='coerce')

                dre_df['ANO_EXERC'] = dre_df['DT_FIM_EXERC'].dt.year
                bpa_df['ANO_EXERC'] = bpa_df['DT_FIM_EXERC'].dt.year

                for year_exerc in dre_df['ANO_EXERC'].dropna().unique():
                    year_exerc = int(year_exerc)
                    if year_exerc == 2020:
                        print(f"Ignorando ano 2020 para CNPJ {normalized_cnpj}")
                        continue
                    print(f"Processando ano de exercício: {year_exerc}")
                    dre_year_df = dre_df[dre_df['ANO_EXERC'] == year_exerc]
                    bpa_year_df = bpa_df[bpa_df['ANO_EXERC'] == year_exerc]

                    data = process_company_data(normalized_cnpj, year_exerc, dre_year_df, bpa_year_df)
                    if data:
                        if not any(f.Ano == str(year_exerc) for f in financials):
                            financials.append(data)
                        else:
                            print(f"Ano {year_exerc} já processado, ignorando duplicata")
                    else:
                        print(f"Nenhum dado financeiro encontrado para {normalized_cnpj} em {year_exerc}")
            else:
                year_int = int(year)
                if year_int == 2020:
                    print(f"Ignorando ano 2020 (fallback) para CNPJ {normalized_cnpj}")
                    continue
                print(f"DT_FIM_EXERC não disponível, usando ano da URL: {year}")
                data = process_company_data(normalized_cnpj, year_int, dre_df, bpa_df)
                if data and not any(f.Ano == str(year_int) for f in financials):
                    financials.append(data)
                else:
                    print(f"Nenhum dado financeiro encontrado para {normalized_cnpj} em {year} ou ano duplicado")

        except Exception as e:
            print(f"Erro ao processar URL {url}: {str(e)}")
        finally:
            if os.path.exists(TEMP_DIR):
                shutil.rmtree(TEMP_DIR, ignore_errors=True)

    if not financials:
        print(f"Nenhum dado financeiro encontrado para qualquer ano para CNPJ {normalized_cnpj}")
        raise HTTPException(status_code=404, detail="Dados financeiros não encontrados")

    financials.sort(key=lambda x: int(x.Ano))

    # Salva o resultado no cache para reutilização futura
    CACHE_FINANCIALS[normalized_cnpj] = financials

    return financials
