# main.py
from fastapi import APIRouter, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from typing import List
from config import TICKER_TO_CNPJ, CVM_URLS, TEMP_DIR
from cvm_scraper import download_and_extract, find_csv_files, load_csv_data
from data_processor import (
    extrair_passivos_personalizados,
    process_company_data,
    extrair_dre_detalhado,
    process_capital_structure_data,
    process_fluxo_caixa_data,
    extrair_ativos_personalizados,
    calcular_metricas,
)
from models import FinancialData, DREDetalhado, CapitalStructureData, FluxoCaixaData
from utils import normalize_cnpj, setup_temp_dir, cleanup_temp_dir, raise_not_found
import pandas as pd
import os
import re
import logging
import re

router = APIRouter()
logger = logging.getLogger(__name__)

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
        # Extração mais robusta do ano via regex para evitar erros
        match = re.search(r'(\d{4})', url)
        if not match:
            print(f"Ano não encontrado em {url}, pulando...")
            continue

        year = int(match.group(1))
        print(f"Processando URL: {url} (Ano: {year})")

        try:
            download_and_extract(url, TEMP_DIR)
            dre_file, bpa_file, _ = find_csv_files(TEMP_DIR, str(year))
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
                # Fallback caso colunas DT_FIM_EXERC não existam
                if year == 2020:
                    print(f"Ignorando ano 2020 (fallback) para CNPJ {normalized_cnpj}")
                    continue
                data = process_company_data(normalized_cnpj, year, dre_df, bpa_df)
                if data and not any(f.Ano == str(year) for f in financials):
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
        match = re.search(r'(\d{4})', url)
        if not match:
            print(f"Ano não encontrado em {url}, pulando...")
            continue

        year = int(match.group(1))
        print(f"Processando URL: {url} (Ano: {year})")

        try:
            download_and_extract(url, TEMP_DIR)
            dre_file, _, _ = find_csv_files(TEMP_DIR, str(year))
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
                if year == 2020:
                    print(f"Ignorando ano 2020 (fallback) para CNPJ {normalized_cnpj}")
                    continue
                dre_data = extrair_dre_detalhado(normalized_cnpj, year, dre_df)
                if dre_data and not any(d.ano == year for d in dre_detalhado_list):
                    dre_detalhado_list.append(dre_data)
        finally:
            cleanup_temp_dir(TEMP_DIR)

    if not dre_detalhado_list:
        raise_not_found("Dados DRE detalhados não encontrados")
    return sorted(dre_detalhado_list, key=lambda x: x.ano)

@app.get("/ativos_personalizados/{cnpj}")
async def get_ativos_personalizados(cnpj: str):
    normalized_cnpj = normalize_cnpj(cnpj)
    if normalized_cnpj not in [normalize_cnpj(c) for c in TICKER_TO_CNPJ.values()]:
        raise_not_found("CNPJ não encontrado na base")

    setup_temp_dir(TEMP_DIR)
    resultados = []

    for url, _ in CVM_URLS:
        match = re.search(r'(\d{4})', url)
        if not match:
            print(f"Ano não encontrado em {url}, pulando...")
            continue

        year = int(match.group(1))

        try:
            download_and_extract(url, TEMP_DIR)
            _, bpa_file, _ = find_csv_files(TEMP_DIR, str(year))
            if not bpa_file:
                print(f"Arquivo BPA não encontrado para o ano {year}, pulando...")
                continue

            _, bpa_df, _ = load_csv_data(None, bpa_file, None)
            if bpa_df is not None and not bpa_df.empty:
                dados = extrair_ativos_personalizados(normalized_cnpj, year, bpa_df)
                if dados:
                    resultados.append(dados)
        finally:
            cleanup_temp_dir(TEMP_DIR)

    if not resultados:
        raise_not_found("Dados de ativos personalizados não encontrados")

    return sorted(resultados, key=lambda x: x['ano'])

@app.get("/estrutura_capital/{cnpj}", response_model=List[CapitalStructureData])
async def get_capital_structure(cnpj: str):
    normalized_cnpj = normalize_cnpj(cnpj)
    if normalized_cnpj not in [normalize_cnpj(c) for c in TICKER_TO_CNPJ.values()]:
        raise_not_found("CNPJ não encontrado na base")

    setup_temp_dir(TEMP_DIR)
    estrutura = []

    for ano in [2024, 2023, 2022, 2021]:
        arquivos = download_and_extract(normalized_cnpj, ano)
        bpa_df, bpp_df = None, None

        for arq in arquivos:
            if "BPA" in arq:
                bpa_df = load_csv_data(arq)
            elif "BPP" in arq:
                bpp_df = load_csv_data(arq)

        if bpa_df is not None and bpp_df is not None:
            bpa_df = bpa_df[bpa_df['dt_fim_exerc'] == f"31/12/{ano}"]
            bpp_df = bpp_df[bpp_df['dt_fim_exerc'] == f"31/12/{ano}"]

            dados = process_capital_structure_data(bpa_df, bpp_df, ano)
            if dados:
                estrutura.append(dados)

    return estrutura


@app.get("/metricas/{cnpj}")
async def get_metricas_financeiras(cnpj: str):
    normalized_cnpj = normalize_cnpj(cnpj)
    if normalized_cnpj not in [normalize_cnpj(c) for c in TICKER_TO_CNPJ.values()]:
        raise_not_found("CNPJ não encontrado na base")

    setup_temp_dir(TEMP_DIR)
    metricas = []

    for url, _ in CVM_URLS:
        filename = url.split('/')[-1]
        name_without_ext = os.path.splitext(filename)[0]
        year_str = name_without_ext.split('_')[-1]

        try:
            year = int(year_str)
        except ValueError:
            print(f"Ano inválido extraído de {url}: '{year_str}', pulando...")
            continue

        if year < 2021:
            continue

        try:
            download_and_extract(url, TEMP_DIR)
            dre_file, bpa_file, dfc_file = find_csv_files(TEMP_DIR, str(year))
            if not dre_file or not bpa_file:
                continue

            dre_df, bpa_df, dfc_df = load_csv_data(dre_file, bpa_file, dfc_file)
            dre_df['DT_FIM_EXERC'] = pd.to_datetime(dre_df['DT_FIM_EXERC'], errors='coerce')
            dre_df['ANO_EXERC'] = dre_df['DT_FIM_EXERC'].dt.year
            bpa_df['DT_FIM_EXERC'] = pd.to_datetime(bpa_df['DT_FIM_EXERC'], errors='coerce')
            bpa_df['ANO_EXERC'] = bpa_df['DT_FIM_EXERC'].dt.year

            for ano in dre_df['ANO_EXERC'].dropna().unique():
                if int(ano) != year:
                    continue
                dre_year = dre_df[dre_df['ANO_EXERC'] == ano]
                bpa_year = bpa_df[bpa_df['ANO_EXERC'] == ano]

                dados = calcular_metricas(normalized_cnpj, int(ano), dre_year, bpa_year)
                if dados:
                    metricas.append(dados)
        finally:
            cleanup_temp_dir(TEMP_DIR)

    if not metricas:
        raise_not_found("Métricas não encontradas")

    return sorted(metricas, key=lambda x: x['ano'])

@app.get("/fluxo_caixa/{cnpj}", response_model=List[FluxoCaixaData])
async def get_fluxo_caixa(cnpj: str):
    normalized_cnpj = normalize_cnpj(cnpj)
    if normalized_cnpj not in [normalize_cnpj(c) for c in TICKER_TO_CNPJ.values()]:
        raise_not_found("CNPJ não encontrado na base")

    setup_temp_dir(TEMP_DIR)
    resultados = []

    for url, _ in CVM_URLS:
        match = re.search(r'(\d{4})', url)
        if not match:
            print(f"Ano não encontrado em {url}, pulando...")
            continue

        year_str = match.group(1)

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


@app.get("/passivos_personalizados/{cnpj}")
async def get_passivos_personalizados(cnpj: str):
    normalized_cnpj = normalize_cnpj(cnpj)
    if normalized_cnpj not in [normalize_cnpj(c) for c in TICKER_TO_CNPJ.values()]:
        raise HTTPException(status_code=404, detail="CNPJ não encontrado na base")

    setup_temp_dir(TEMP_DIR)
    resultados = []

    for url, _ in CVM_URLS:
        match = re.search(r'(\d{4})', url)
        if not match:
            print(f"Ano não encontrado em {url}, pulando...")
            continue

        year = int(match.group(1))

        try:
            download_and_extract(url, TEMP_DIR)
            _, bpp_file, _ = find_csv_files(TEMP_DIR, str(year))
            if not bpp_file:
                print(f"Arquivo BPP não encontrado para o ano {year}, pulando...")
                continue

            _, bpp_df, _ = load_csv_data(None, bpp_file, None)
            if bpp_df is not None and not bpp_df.empty:
                dados = extrair_passivos_personalizados(normalized_cnpj, year, bpp_df)
                if dados:
                    resultados.append(dados)
        except Exception as e:
            print(f"Erro ao processar ano {year}: {str(e)}")
        finally:
            cleanup_temp_dir(TEMP_DIR)

    if not resultados:
        raise HTTPException(status_code=404, detail="Dados de passivos personalizados não encontrados")

    return sorted(resultados, key=lambda x: x['ano'])
