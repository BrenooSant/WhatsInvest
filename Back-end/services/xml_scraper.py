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

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

TICKER_TO_CNPJ = {
    "RRRP3": "12.091.809/0001-55",
    "TTEN3": "94.813.102/0001-70",
    "PETR3": "33.000.167/0001-01",
    "VALE3": "33.592.510/0001-54",
    "ITUB4": "60.701.190/0001-04",  # Itaú Unibanco
    "BBDC4": "58.160.789/0001-28",  # Bradesco
    "ABEV3": "07.526.557/0001-00",  # Ambev
    "B3SA3": "09.346.601/0001-25",  # B3
    "BBAS3": "00.000.000/0001-91",  # Banco do Brasil
    "MGLU3": "08.402.241/0001-40",  # Magazine Luiza
    "AMER3": "07.625.200/0001-89",  # Americanas (antigo BTOW3)
    "CIEL3": "01.027.058/0001-91",  # Cielo
    "BRFS3": "01.838.723/0001-27",  # BRF
    "GOLL4": "06.164.253/0001-87",  # Gol
    "LREN3": "71.614.234/0001-07"   # Lojas Renner
}

CVM_URLS = [
    "https://dados.cvm.gov.br/dados/CIA_ABERTA/DOC/DFP/DADOS/dfp_cia_aberta_2021.zip",
    "https://dados.cvm.gov.br/dados/CIA_ABERTA/DOC/DFP/DADOS/dfp_cia_aberta_2022.zip",
    "https://dados.cvm.gov.br/dados/CIA_ABERTA/DOC/DFP/DADOS/dfp_cia_aberta_2023.zip"
    "https://dados.cvm.gov.br/dados/CIA_ABERTA/DOC/DFP/DADOS/dfp_cia_aberta_2024.zip"
]

TEMP_DIR = "temp_cvm_files"

class FinancialData(BaseModel):
    Ano: str
    Receita_Liquida: str
    Lucro_Liquido: str
    ROE: float

def normalize_cnpj(cnpj: str) -> str:
    cnpj = ''.join(filter(str.isdigit, cnpj))
    if len(cnpj) != 14:
        return cnpj
    return f"{cnpj[:2]}.{cnpj[2:5]}.{cnpj[5:8]}/{cnpj[8:12]}-{cnpj[12:]}"

def format_currency(value: float) -> str:
    return f"R$ {value:,.2f}".replace(",", "v").replace(".", ",").replace("v", ".")

def download_and_extract(url: str, extract_to: str):
    try:
        response = requests.get(url, timeout=10)
        response.raise_for_status()
        with zipfile.ZipFile(io.BytesIO(response.content)) as z:
            z.extractall(extract_to)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao baixar arquivos: {str(e)}")

def process_company_data(cnpj: str, year: str, dre_df: pd.DataFrame, bpa_df: pd.DataFrame) -> Optional[FinancialData]:
    try:
        dre_company = dre_df[dre_df['CNPJ_CIA'] == cnpj]
        bpa_company = bpa_df[bpa_df['CNPJ_CIA'] == cnpj]

        if dre_company.empty or bpa_company.empty:
            return None

        receita = dre_company[dre_company['CD_CONTA'] == '3.01']['VL_CONTA'].iloc[0] if not dre_company[dre_company['CD_CONTA'] == '3.01'].empty else 0
        lucro = dre_company[dre_company['CD_CONTA'] == '3.11']['VL_CONTA'].iloc[0] if not dre_company[dre_company['CD_CONTA'] == '3.11'].empty else 0
        pl = bpa_company[bpa_company['CD_CONTA'] == '2.03']['VL_CONTA'].iloc[0] if not bpa_company[bpa_company['CD_CONTA'] == '2.03'].empty else 1

        roe = (lucro / pl) * 100 if pl else 0

        return FinancialData(
            Ano=str(year),
            Receita_Liquida=format_currency(receita),
            Lucro_Liquido=format_currency(lucro),
            ROE=round(roe, 2))
    except Exception:
        return None

@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "tickers_loaded": len(TICKER_TO_CNPJ),
        "api": "Empresas API",
        "version": "1.0.0"
    }

@app.get("/ticker/{ticker}/cnpj")
async def get_cnpj(ticker: str):
    ticker_upper = ticker.upper()
    if ticker_upper not in TICKER_TO_CNPJ:
        raise HTTPException(status_code=404, detail=f"Ticker {ticker} não encontrado")
    return {"ticker": ticker_upper, "cnpj": TICKER_TO_CNPJ[ticker_upper]}

@app.get("/financials/{cnpj}")
async def get_financials(cnpj: str):
    normalized_cnpj = normalize_cnpj(cnpj)
    if normalized_cnpj not in TICKER_TO_CNPJ.values():
        raise HTTPException(status_code=404, detail="CNPJ não encontrado na base")
    
    os.makedirs(TEMP_DIR, exist_ok=True)
    financials = []
    
    for url, year in zip(CVM_URLS, [2021, 2022, 2023]):
        try:
            download_and_extract(url, TEMP_DIR)
            
            dre_file = os.path.join(TEMP_DIR, f"dfp_cia_aberta_DRE_con_{year}.csv")
            bpa_file = os.path.join(TEMP_DIR, f"dfp_cia_aberta_BPA_con_{year}.csv")
            
            if not os.path.exists(dre_file) or not os.path.exists(bpa_file):
                continue
                
            dre_df = pd.read_csv(dre_file, sep=';', encoding='latin1')
            bpa_df = pd.read_csv(bpa_file, sep=';', encoding='latin1')
            
            dre_df['CNPJ_CIA'] = dre_df['CNPJ_CIA'].apply(normalize_cnpj)
            bpa_df['CNPJ_CIA'] = bpa_df['CNPJ_CIA'].apply(normalize_cnpj)
            
            data = process_company_data(normalized_cnpj, year, dre_df, bpa_df)
            if data:
                financials.append(data)
                
        except Exception as e:
            print(f"Erro ao processar ano {year}: {str(e)}")
        finally:
            if os.path.exists(TEMP_DIR):
                shutil.rmtree(TEMP_DIR, ignore_errors=True)
    
    if not financials:
        raise HTTPException(status_code=404, detail="Dados financeiros não encontrados")
    
    return financials