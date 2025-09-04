from fastapi import APIRouter, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from typing import Dict, List
from config import TICKER_TO_CNPJ, CVM_URLS, TEMP_DIR
from cvm_scraper import find_parquet_files, load_bpp_data 
from data_processor import (
    extrair_capex,
    process_company_data,
    extrair_dre_detalhado,
    process_capital_structure_data,
    process_fluxo_caixa_data,
    extrair_ativos_personalizados,
    calcular_metricas,
    process_passivo_data,
    extrair_patrimonio_liquido
)
from models import CAPEXData, FinancialData, DREDetalhado, CapitalStructureData, FluxoCaixaData, PassivoData, PatrimonioLiquidoData
from utils import normalize_cnpj, setup_temp_dir, cleanup_temp_dir, raise_not_found
import pandas as pd
import os
import re
import logging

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
        raise_not_found(f"Ticker {ticker} não encontrado")
    return {"ticker": ticker_upper, "cnpj": TICKER_TO_CNPJ[ticker_upper]}

# ---------------------------- FINANCIALS ----------------------------
@app.get("/financials/{cnpj}", response_model=List[FinancialData])
async def get_financials(cnpj: str):
    normalized_cnpj = normalize_cnpj(cnpj)
    if normalized_cnpj not in [normalize_cnpj(c) for c in TICKER_TO_CNPJ.values()]:
        raise_not_found("CNPJ não encontrado na base")

    financials = []
    for _, year in CVM_URLS:
        dre_file, bpa_file, _, _ = find_parquet_files(str(year))
        if not dre_file or not bpa_file:
            continue

        dre_df = pd.read_parquet(dre_file)
        bpa_df = pd.read_parquet(bpa_file)

        dre_df['ANO_EXERC'] = pd.to_datetime(dre_df['DT_FIM_EXERC'], errors='coerce').dt.year
        bpa_df['ANO_EXERC'] = pd.to_datetime(bpa_df['DT_FIM_EXERC'], errors='coerce').dt.year

        for year_exerc in dre_df['ANO_EXERC'].dropna().unique():
            year_exerc = int(year_exerc)
            if year_exerc == 2020:
                continue
            dre_year_df = dre_df[(dre_df['ANO_EXERC'] == year_exerc) & (dre_df['CNPJ_CIA'] == normalized_cnpj)]
            bpa_year_df = bpa_df[(bpa_df['ANO_EXERC'] == year_exerc) & (bpa_df['CNPJ_CIA'] == normalized_cnpj)]
            data = process_company_data(normalized_cnpj, year_exerc, dre_year_df, bpa_year_df)
            if data and not any(f.Ano == str(year_exerc) for f in financials):
                financials.append(data)

    if not financials:
        raise_not_found("Dados financeiros não encontrados")
    return sorted(financials, key=lambda x: int(x.Ano))

# ---------------------------- DRE DETALHADO ----------------------------
@app.get("/dre_detalhado/{cnpj}", response_model=List[DREDetalhado])
async def get_dre_detalhado(cnpj: str):
    normalized_cnpj = normalize_cnpj(cnpj)
    if normalized_cnpj not in [normalize_cnpj(c) for c in TICKER_TO_CNPJ.values()]:
        raise_not_found("CNPJ não encontrado na base")

    dre_list = []
    for _, year in CVM_URLS:
        dre_file, _, _, _ = find_parquet_files(str(year))
        if not dre_file:
            continue

        dre_df = pd.read_parquet(dre_file)
        dre_df['ANO_EXERC'] = pd.to_datetime(dre_df['DT_FIM_EXERC'], errors='coerce').dt.year
        dre_year_df = dre_df[(dre_df['CNPJ_CIA'] == normalized_cnpj) & (dre_df['ANO_EXERC'] == year)]
        if dre_year_df.empty:
            continue

        dre_data = extrair_dre_detalhado(normalized_cnpj, year, dre_year_df)
        if dre_data:
            dre_list.append(dre_data)

    if not dre_list:
        raise_not_found("Dados DRE detalhados não encontrados")
    return sorted(dre_list, key=lambda x: x.ano)

# ---------------------------- ESTRUTURA DE CAPITAL ----------------------------
@app.get("/estrutura_capital/{cnpj}", response_model=List[CapitalStructureData])
async def get_capital_structure(cnpj: str):
    normalized_cnpj = normalize_cnpj(cnpj)
    estrutura = []
    for _, year in CVM_URLS:
        if year < 2021:
            continue

        dre_file, bpa_file, _, bpp_file = find_parquet_files(str(year))
        if not dre_file or not bpa_file or not bpp_file:
            continue

        dre_df = pd.read_parquet(dre_file)
        bpa_df = pd.read_parquet(bpa_file)
        bpp_df = pd.read_parquet(bpp_file)

        dre_year = dre_df[(dre_df['CNPJ_CIA'] == normalized_cnpj) &
                          (pd.to_datetime(dre_df['DT_FIM_EXERC']).dt.year == year)]
        bpa_year = bpa_df[(bpa_df['CNPJ_CIA'] == normalized_cnpj) &
                          (pd.to_datetime(bpa_df['DT_FIM_EXERC']).dt.year == year)]
        bpp_year = bpp_df[(bpp_df['CNPJ_CIA'] == normalized_cnpj) &
                          (pd.to_datetime(bpp_df['DT_FIM_EXERC']).dt.year == year)]

        dados = process_capital_structure_data(bpa_year, bpp_year, year, dre_year)
        if dados:
            estrutura.append(dados)

    if not estrutura:
        raise_not_found("Estrutura de capital não encontrada")
    return sorted(estrutura, key=lambda x: x.ano)

# ---------------------------- MÉTRICAS ----------------------------
@app.get("/metricas/{cnpj}")
async def get_metricas_financeiras(cnpj: str):
    normalized_cnpj = normalize_cnpj(cnpj)
    metricas = []

    for _, year in CVM_URLS:
        if year < 2021:
            continue
        dre_file, bpa_file, _ = find_parquet_files(str(year))
        if not dre_file or not bpa_file:
            continue

        dre_df = pd.read_parquet(dre_file)
        bpa_df = pd.read_parquet(bpa_file)

        dre_year = dre_df[(dre_df['CNPJ_CIA'] == normalized_cnpj) & (pd.to_datetime(dre_df['DT_FIM_EXERC']).dt.year == year)]
        bpa_year = bpa_df[(bpa_df['CNPJ_CIA'] == normalized_cnpj) & (pd.to_datetime(bpa_df['DT_FIM_EXERC']).dt.year == year)]

        dados = calcular_metricas(normalized_cnpj, year, dre_year, bpa_year)
        if dados:
            metricas.append(dados)

    if not metricas:
        raise_not_found("Métricas não encontradas")
    return sorted(metricas, key=lambda x: x['ano'])

# ---------------------------- FLUXO DE CAIXA ----------------------------
@app.get("/fluxo_caixa/{cnpj}", response_model=List[FluxoCaixaData])
async def get_fluxo_caixa(cnpj: str):
    normalized_cnpj = normalize_cnpj(cnpj)
    resultados = []
    for _, year in CVM_URLS:
        if year < 2021:
            continue

        # Extrair arquivos Parquet
        _, _, dfc_file, _ = find_parquet_files(str(year))
        if not dfc_file:
            continue

        # Ler o DataFrame completo do DFC
        dfc_df = pd.read_parquet(dfc_file)

        # Chamar a função passando o DataFrame completo + CNPJ + ano
        dados = process_fluxo_caixa_data(dfc_df, normalized_cnpj, year)
        if dados:
            resultados.append(dados)

    if not resultados:
        raise_not_found("Fluxo de caixa não encontrado")
    
    # Ordenar pelo ano
    return sorted(resultados, key=lambda x: x.ano)

# ---------------------------- CAPEX ----------------------------
@app.get("/capex/{cnpj}", response_model=List[float])
async def get_capex(cnpj: str):
    normalized_cnpj = normalize_cnpj(cnpj)
    capex_anos = []

    for _, year in CVM_URLS:
        if year < 2021:
            continue

        _, _, dfc_file, _ = find_parquet_files(str(year))
        if not dfc_file:
            continue

        dfc_df = pd.read_parquet(dfc_file)

        valor_capex = extrair_capex(year, dfc_df, normalized_cnpj)  # ordem correta
        if valor_capex:
            capex_anos.append(valor_capex['capex'])

    if not capex_anos:
        raise_not_found("CAPEX não encontrado")
    return capex_anos


# ---------------------------- ATIVOS PERSONALIZADOS ----------------------------
@app.get("/ativos_personalizados/{cnpj}", response_model=List[Dict[str, str]])
async def get_ativos_personalizados(cnpj: str):
    try:
        normalized_cnpj = normalize_cnpj(cnpj)
        ativos_anos = []

        for _, year in CVM_URLS:
            if year < 2021:
                continue

            # Encontrar arquivos Parquet
            _, bpa_file, _, _ = find_parquet_files(str(year))
            if not bpa_file:
                logger.warning(f"Arquivo BPA não encontrado para o ano {year}")
                continue

            bpa_df = pd.read_parquet(bpa_file)

            # Normalizar colunas críticas
            bpa_df.loc[:, "CNPJ_CIA"] = bpa_df["CNPJ_CIA"].astype(str).str.zfill(14)
            bpa_df.loc[:, "DT_FIM_EXERC"] = pd.to_datetime(bpa_df["DT_FIM_EXERC"], errors="coerce")
            bpa_df.loc[:, "DS_CONTA"] = bpa_df["DS_CONTA"].str.strip().str.lower()  # Normalizar DS_CONTA

            # Filtrar dados da empresa no ano específico
            bpa_year = bpa_df[
                (bpa_df["CNPJ_CIA"] == normalized_cnpj)
                & (bpa_df["DT_FIM_EXERC"].dt.year == year)
            ]

            if bpa_year.empty:
                logger.info(f"Nenhum dado encontrado para CNPJ {normalized_cnpj} no ano {year}")
                continue

            # Log para verificar DS_CONTA
            logger.info(f"Valores em DS_CONTA para o ano {year}: {bpa_year['DS_CONTA'].unique().tolist()}")

            # Extrair ativos personalizados
            valor_ativo = extrair_ativos_personalizados(normalized_cnpj, year, bpa_year)
            ativos_anos.append(valor_ativo)

        if not ativos_anos:
            raise_not_found("Ativos personalizados não encontrados")

        return sorted(ativos_anos, key=lambda x: x["ano"])
    except Exception as e:
        logger.error(f"Erro ao processar ativos personalizados para CNPJ {cnpj}: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Erro interno: {str(e)}")
# ---------------------------- PASSIVO ----------------------------
# main.py
@app.get("/passivo/{cnpj}", response_model=List[PassivoData])
async def get_passivo(cnpj: str):
    normalized_cnpj = normalize_cnpj(cnpj)
    resultados = []

    for _, year in CVM_URLS:
        if year < 2021:
            continue

        _, _, _, bpp_file = find_parquet_files(str(year))
        if not bpp_file:
            logger.warning(f"Arquivo BPP não encontrado para o ano {year}")
            continue

        bpp_df = pd.read_parquet(bpp_file)
        bpp_df["DT_FIM_EXERC"] = pd.to_datetime(bpp_df["DT_FIM_EXERC"], errors="coerce")
        bpp_df["DS_CONTA"] = bpp_df["DS_CONTA"].str.strip().str.lower()  # Normalizar DS_CONTA

        # Filtra CNPJ e ano
        bpp_year_df = bpp_df[
            (bpp_df["CNPJ_CIA"] == normalized_cnpj)
            & (bpp_df["DT_FIM_EXERC"].dt.year == year)
        ]

        if bpp_year_df.empty:
            logger.info(f"Nenhum dado encontrado para CNPJ {normalized_cnpj} no ano {year}")
            continue

        # Log para verificar DS_CONTA
        logger.info(f"Valores em DS_CONTA para o ano {year}: {bpp_year_df['DS_CONTA'].unique().tolist()}")

        dados = process_passivo_data(bpp_year_df, year)
        if dados:
            resultados.append(dados)

    if not resultados:
        raise_not_found("Passivo não encontrado")

    return sorted(resultados, key=lambda x: x.ano)

# ---------------------------- PATRIMÔNIO LÍQUIDO ----------------------------
@app.get("/patrimonio_liquido/{cnpj}", response_model=List[PatrimonioLiquidoData])
async def get_patrimonio_liquido(cnpj: str):
    normalized_cnpj = normalize_cnpj(cnpj)
    resultados = []

    for _, year in CVM_URLS:
        _, _, _, bpp_file = find_parquet_files(str(year))  # Corrigido: 4 arquivos
        if not bpp_file:
            continue

        bpp_df = pd.read_parquet(bpp_file)
        bpp_df['DT_FIM_EXERC'] = pd.to_datetime(bpp_df['DT_FIM_EXERC'], errors='coerce')

        bpp_year_df = bpp_df[
            (bpp_df['CNPJ_CIA'] == normalized_cnpj) &
            (bpp_df['DT_FIM_EXERC'].dt.year == year)
        ]
        if bpp_year_df.empty:
            continue

        valor = extrair_patrimonio_liquido(bpp_year_df)
        if valor is not None:
            resultados.append({"ano": year, "valor": round(valor, 2)})

    if not resultados:
        raise_not_found("Dados de patrimônio líquido não encontrados")

    return sorted(resultados, key=lambda x: x["ano"])