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
    # Adicione outros tickers se necessário, com os CNPJs corretos
}

CVM_URLS = [
    "https://dados.cvm.gov.br/dados/CIA_ABERTA/DOC/DFP/DADOS/dfp_cia_aberta_2021.zip",
    "https://dados.cvm.gov.br/dados/CIA_ABERTA/DOC/DFP/DADOS/dfp_cia_aberta_2022.zip",
    "https://dados.cvm.gov.br/dados/CIA_ABERTA/DOC/DFP/DADOS/dfp_cia_aberta_2023.zip",
    # URL de 2024 removida, pois pode não existir
]

TEMP_DIR = "temp_cvm_files"

class FinancialData(BaseModel):
    Ano: str
    Receita_Liquida: str
    Lucro_Liquido: str
    ROE: float

def normalize_cnpj(cnpj: str) -> str:
    # Remove qualquer caractere não numérico
    cnpj = ''.join(filter(str.isdigit, cnpj))
    # Retorna apenas números para compatibilidade com CSVs
    return cnpj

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
    except Exception as e:
        print(f"Erro ao baixar/extrair {url}: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Erro ao baixar arquivos: {str(e)}")

def process_company_data(cnpj: str, year: str, dre_df: pd.DataFrame, bpa_df: pd.DataFrame) -> Optional[FinancialData]:
    try:
        dre_company = dre_df[dre_df['CNPJ_CIA'] == cnpj]
        bpa_company = bpa_df[bpa_df['CNPJ_CIA'] == cnpj]
        print(f"CNPJ buscado: {cnpj}")
        print(f"DRE rows: {len(dre_company)}, BPA rows: {len(bpa_company)}")
        print(f"CNPJs no DRE: {dre_df['CNPJ_CIA'].unique().tolist()[:5]}")  # Mostra apenas 5 para evitar log extenso
        print(f"CNPJs no BPA: {bpa_df['CNPJ_CIA'].unique().tolist()[:5]}")

        if dre_company.empty or bpa_company.empty:
            print(f"Nenhum dado encontrado para CNPJ {cnpj} no ano {year}")
            return None

        receita_row = dre_company[dre_company['CD_CONTA'] == '3.01']
        lucro_row = dre_company[dre_company['CD_CONTA'] == '3.11']
        pl_row = bpa_company[bpa_company['CD_CONTA'] == '2.03']
        print(f"Receita rows: {len(receita_row)}, Lucro rows: {len(lucro_row)}, PL rows: {len(pl_row)}")

        receita = receita_row['VL_CONTA'].iloc[0] if not receita_row.empty else 0
        lucro = lucro_row['VL_CONTA'].iloc[0] if not lucro_row.empty else 0
        pl = pl_row['VL_CONTA'].iloc[0] if not pl_row.empty else 1

        roe = (lucro / pl) * 100 if pl != 0 else 0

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
        "status": "healthy",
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

@app.get("/financials/{cnpj}")
async def get_financials(cnpj: str):
    normalized_cnpj = normalize_cnpj(cnpj)
    print(f"Buscando dados financeiros para CNPJ: {normalized_cnpj}")
    if normalized_cnpj not in [normalize_cnpj(c) for c in TICKER_TO_CNPJ.values()]:
        print(f"CNPJ {normalized_cnpj} não encontrado na base")
        raise HTTPException(status_code=404, detail="CNPJ não encontrado na base")
    
    os.makedirs(TEMP_DIR, exist_ok=True)
    financials = []
    
    for url, year in zip(CVM_URLS, [2021, 2022, 2023]):
        print(f"Processando ano {year} com URL: {url}")
        try:
            download_and_extract(url, TEMP_DIR)
            dre_file = os.path.join(TEMP_DIR, f"dfp_cia_aberta_DRE_con_{year}.csv")
            bpa_file = os.path.join(TEMP_DIR, f"dfp_cia_aberta_BPA_con_{year}.csv")
            print(f"Arquivos: DRE={os.path.exists(dre_file)}, BPA={os.path.exists(bpa_file)}")
            
            if not os.path.exists(dre_file) or not os.path.exists(bpa_file):
                print(f"Arquivos ausentes para o ano {year}")
                continue
                
            dre_df = pd.read_csv(dre_file, sep=';', encoding='latin1')
            bpa_df = pd.read_csv(bpa_file, sep=';', encoding='latin1')
            print(f"Colunas DRE: {dre_df.columns.tolist()}")
            print(f"Colunas BPA: {bpa_df.columns.tolist()}")
            
            dre_df['CNPJ_CIA'] = dre_df['CNPJ_CIA'].apply(normalize_cnpj)
            bpa_df['CNPJ_CIA'] = bpa_df['CNPJ_CIA'].apply(normalize_cnpj)
            
            data = process_company_data(normalized_cnpj, year, dre_df, bpa_df)
            if data:
                financials.append(data)
            else:
                print(f"Nenhum dado financeiro encontrado para {normalized_cnpj} em {year}")
                
        except Exception as e:
            print(f"Erro ao processar ano {year}: {str(e)}")
        finally:
            if os.path.exists(TEMP_DIR):
                shutil.rmtree(TEMP_DIR, ignore_errors=True)
    
    if not financials:
        print(f"Nenhum dado financeiro encontrado para qualquer ano para CNPJ {normalized_cnpj}")
        raise HTTPException(status_code=404, detail="Dados financeiros não encontrados")
    
    return financials