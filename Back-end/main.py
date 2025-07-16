# main.py
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from typing import List
from config import TICKER_TO_CNPJ, CVM_URLS, TEMP_DIR
from cvm_scraper import download_and_extract, find_csv_files, load_csv_data
from data_processor import process_company_data, extrair_dre_detalhado, process_capital_structure_data, process_fluxo_caixa_data
from models import FinancialData, DREDetalhado, CapitalStructureData, FluxoCaixaData
from utils import normalize_cnpj, setup_temp_dir, cleanup_temp_dir, raise_not_found
import pandas as pd

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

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
        raise_not_found(f"Ticker {ticker} não encontrado")
    return {"ticker": ticker_upper, "cnpj": TICKER_TO_CNPJ[ticker_upper]}

@app.get("/financials/{cnpj}", response_model=List[FinancialData])
async def get_financials(cnpj: str):
    normalized_cnpj = normalize_cnpj(cnpj)
    if normalized_cnpj not in [normalize_cnpj(c) for c in TICKER_TO_CNPJ.values()]:
        print(f"CNPJ {normalized_cnpj} não encontrado na base")
        raise_not_found("CNPJ não encontrado na base")

    setup_temp_dir(TEMP_DIR)
    financials = []

    for url, _ in CVM_URLS:
        year = url.split('_')[-2]
        print(f"Processando URL: {url} (Ano: {year})")
        try:
            download_and_extract(url, TEMP_DIR)
            dre_file, bpa_file, _ = find_csv_files(TEMP_DIR, year)
            if not dre_file or not bpa_file:
                print(f"Arquivos DRE ou BPA não encontrados para o ano {year}")
                continue

            dre_df, bpa_df, _ = load_csv_data(dre_file, bpa_file)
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
                    if data and not any(f.Ano == str(year_exerc) for f in financials):
                        financials.append(data)
            else:
                year_int = int(year)
                if year_int == 2020:
                    print(f"Ignorando ano 2020 (fallback) para CNPJ {normalized_cnpj}")
                    continue
                data = process_company_data(normalized_cnpj, year_int, dre_df, bpa_df)
                if data and not any(f.Ano == str(year_int) for f in financials):
                    financials.append(data)
        finally:
            cleanup_temp_dir(TEMP_DIR)

    if not financials:
        raise_not_found("Dados financeiros não encontrados")
    return sorted(financials, key=lambda x: int(x.Ano))

@app.get("/dre_detalhado/{cnpj}", response_model=List[DREDetalhado])
async def get_dre_detalhado(cnpj: str):
    normalized_cnpj = normalize_cnpj(cnpj)
    if normalized_cnpj not in [normalize_cnpj(c) for c in TICKER_TO_CNPJ.values()]:
        raise_not_found("CNPJ não encontrado na base")

    setup_temp_dir(TEMP_DIR)
    dre_detalhado_list = []

    for url, _ in CVM_URLS:
        year = url.split('_')[-2]
        print(f"Processando URL: {url} (Ano: {year})")
        try:
            download_and_extract(url, TEMP_DIR)
            dre_file, _, _ = find_csv_files(TEMP_DIR, year)
            if not dre_file:
                print(f"Arquivo DRE não encontrado para o ano {year}")
                continue

            dre_df, _, _ = load_csv_data(dre_file, None)
            if 'DT_FIM_EXERC' in dre_df.columns:
                dre_df['DT_FIM_EXERC'] = pd.to_datetime(dre_df['DT_FIM_EXERC'], errors='coerce')
                dre_df['ANO_EXERC'] = dre_df['DT_FIM_EXERC'].dt.year
                for year_exerc in dre_df['ANO_EXERC'].dropna().unique():
                    year_exerc = int(year_exerc)
                    if year_exerc == 2020:
                        print(f"Ignorando ano 2020 para CNPJ {normalized_cnpj}")
                        continue
                    dre_year_df = dre_df[dre_df['ANO_EXERC'] == year_exerc]
                    dre_data = extrair_dre_detalhado(normalized_cnpj, year_exerc, dre_year_df)
                    if dre_data and not any(d.ano == year_exerc for d in dre_detalhado_list):
                        dre_detalhado_list.append(dre_data)
            else:
                year_int = int(year)
                if year_int == 2020:
                    print(f"Ignorando ano 2020 (fallback) para CNPJ {normalized_cnpj}")
                    continue
                dre_data = extrair_dre_detalhado(normalized_cnpj, year_int, dre_df)
                if dre_data and not any(d.ano == year_int for d in dre_detalhado_list):
                    dre_detalhado_list.append(dre_data)
        finally:
            cleanup_temp_dir(TEMP_DIR)

    if not dre_detalhado_list:
        raise_not_found("Dados DRE detalhados não encontrados")
    return sorted(dre_detalhado_list, key=lambda x: x.ano)

@app.get("/estrutura_capital/{cnpj}", response_model=List[CapitalStructureData])
async def get_capital_structure(cnpj: str):
    normalized_cnpj = normalize_cnpj(cnpj)
    if normalized_cnpj not in [normalize_cnpj(c) for c in TICKER_TO_CNPJ.values()]:
        raise_not_found("CNPJ não encontrado na base")

    setup_temp_dir(TEMP_DIR)
    estrutura = []

    for url, _ in CVM_URLS:
        year = url.split('_')[-2]
        try:
            download_and_extract(url, TEMP_DIR)
            dre_file, bpa_file, _ = find_csv_files(TEMP_DIR, year)
            if not dre_file or not bpa_file:
                continue

            dre_df, bpa_df, _ = load_csv_data(dre_file, bpa_file)
            if 'DT_FIM_EXERC' in bpa_df.columns:
                bpa_df['DT_FIM_EXERC'] = pd.to_datetime(bpa_df['DT_FIM_EXERC'], errors='coerce')
                bpa_df['ANO_EXERC'] = bpa_df['DT_FIM_EXERC'].dt.year
                dre_df['DT_FIM_EXERC'] = pd.to_datetime(dre_df['DT_FIM_EXERC'], errors='coerce')
                dre_df['ANO_EXERC'] = dre_df['DT_FIM_EXERC'].dt.year

                for year_exerc in bpa_df['ANO_EXERC'].dropna().unique():
                    if int(year_exerc) < 2021:
                        continue
                    bpa_year_df = bpa_df[bpa_df['ANO_EXERC'] == year_exerc]
                    dre_year_df = dre_df[dre_df['ANO_EXERC'] == year_exerc]
                    data = process_capital_structure_data(normalized_cnpj, int(year_exerc), dre_year_df, bpa_year_df)
                    if data and not any(e.ano == int(year_exerc) for e in estrutura):
                        estrutura.append(data)
        finally:
            cleanup_temp_dir(TEMP_DIR)

    if not estrutura:
        raise_not_found("Dados de estrutura de capital não encontrados")
    return sorted(estrutura, key=lambda x: x.ano)

@app.get("/fluxo_caixa/{cnpj}", response_model=List[FluxoCaixaData])
async def get_fluxo_caixa(cnpj: str):
    normalized_cnpj = normalize_cnpj(cnpj)
    if normalized_cnpj not in [normalize_cnpj(c) for c in TICKER_TO_CNPJ.values()]:
        raise_not_found("CNPJ não encontrado na base")

    setup_temp_dir(TEMP_DIR)
    resultados = []

    for url, _ in CVM_URLS:
        year_str = url.split('_')[-2]
        try:
            download_and_extract(url, TEMP_DIR)
            _, _, dfc_file = find_csv_files(TEMP_DIR, year_str)
            if not dfc_file:
                print(f"Arquivo DFC não encontrado para o ano {year_str}")
                continue

            _, _, dfc_df = load_csv_data(None, None, dfc_file)
            if 'DT_FIM_EXERC' in dfc_df.columns:
                dfc_df['DT_FIM_EXERC'] = pd.to_datetime(dfc_df['DT_FIM_EXERC'], errors='coerce')
                dfc_df['ANO_EXERC'] = dfc_df['DT_FIM_EXERC'].dt.year
                anos = dfc_df['ANO_EXERC'].dropna().unique()
            else:
                anos = [int(year_str)]

            for ano in anos:
                dfc_ano = dfc_df[dfc_df['ANO_EXERC'] == ano]
                resultado = process_fluxo_caixa_data(normalized_cnpj, int(ano), dfc_ano)
                if resultado:
                    resultados.append(resultado)
        finally:
            cleanup_temp_dir(TEMP_DIR)

    return sorted(resultados, key=lambda x: x.ano)