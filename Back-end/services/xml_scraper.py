from fastapi import FastAPI
from pydantic import BaseModel
from typing import List
import pandas as pd
import requests
import zipfile
import io
import os

app = FastAPI()

urls = [
    "https://dados.cvm.gov.br/dados/CIA_ABERTA/DOC/DFP/DADOS/dfp_cia_aberta_2021.zip",
    "https://dados.cvm.gov.br/dados/CIA_ABERTA/DOC/DFP/DADOS/dfp_cia_aberta_2022.zip",
    "https://dados.cvm.gov.br/dados/CIA_ABERTA/DOC/DFP/DADOS/dfp_cia_aberta_2023.zip",
    "https://dados.cvm.gov.br/dados/CIA_ABERTA/DOC/DFP/DADOS/dfp_cia_aberta_2024.zip"
]

temp_dir = "temp_cvm_files"

def download_and_extract_zip(url, extract_to):
    response = requests.get(url)
    if response.status_code == 200:
        with zipfile.ZipFile(io.BytesIO(response.content)) as z:
            z.extractall(extract_to)
    else:
        raise Exception(f"Failed to download {url}: Status code {response.status_code}")

def format_currency(value):
    return f"R$ {value:,.2f}".replace(",", "v").replace(".", ",").replace("v", ".")

def process_financial_data(company_cnpj, years):
    os.makedirs(temp_dir, exist_ok=True)

    def normalize_cnpj(cnpj):
        return ''.join(filter(str.isdigit, str(cnpj)))

    company_cnpj = normalize_cnpj(company_cnpj)

    rentability_table = pd.DataFrame(columns=['Ano', 'ROE (%)'])
    financial_table = pd.DataFrame(columns=['Ano', 'Receita Líquida (R$)', 'Lucro Líquido (R$)', 'ROE (%)'])

    for url, year in zip(urls, years):
        download_and_extract_zip(url, temp_dir)

        dre_file = os.path.join(temp_dir, f"dfp_cia_aberta_DRE_con_{year}.csv")
        bpa_file = os.path.join(temp_dir, f"dfp_cia_aberta_BPA_con_{year}.csv")

        if not os.path.exists(dre_file) or not os.path.exists(bpa_file):
            continue

        try:
            dre_df = pd.read_csv(dre_file, sep=';', encoding='latin1')
            bpa_df = pd.read_csv(bpa_file, sep=';', encoding='latin1')
        except:
            continue

        dre_df['CNPJ_CIA'] = dre_df['CNPJ_CIA'].apply(normalize_cnpj)
        bpa_df['CNPJ_CIA'] = bpa_df['CNPJ_CIA'].apply(normalize_cnpj)

        dre_df = dre_df[dre_df['CNPJ_CIA'] == company_cnpj]
        bpa_df = bpa_df[bpa_df['CNPJ_CIA'] == company_cnpj]

        if dre_df.empty or bpa_df.empty:
            continue

        receita_liquida = dre_df[dre_df['CD_CONTA'] == '3.01']['VL_CONTA'].iloc[0] if not dre_df[dre_df['CD_CONTA'] == '3.01'].empty else 0
        lucro_liquido = dre_df[dre_df['CD_CONTA'] == '3.11']['VL_CONTA'].iloc[0] if not dre_df[dre_df['CD_CONTA'] == '3.11'].empty else 0
        patrimonio_liquido = bpa_df[bpa_df['CD_CONTA'] == '2.03']['VL_CONTA'].iloc[0] if not bpa_df[bpa_df['CD_CONTA'] == '2.03'].empty else 1

        roe = (lucro_liquido / patrimonio_liquido) * 100 if patrimonio_liquido else 0

        rentability_table = pd.concat([rentability_table, pd.DataFrame({
            'Ano': [year],
            'ROE (%)': [round(roe, 2)]
        })], ignore_index=True)

        financial_table = pd.concat([financial_table, pd.DataFrame({
            'Ano': [year],
            'Receita Líquida (R$)': [format_currency(receita_liquida)],
            'Lucro Líquido (R$)': [format_currency(lucro_liquido)],
            'ROE (%)': [round(roe, 2)]
        })], ignore_index=True)

        # Limpa os arquivos temporários
        for file in os.listdir(temp_dir):
            os.remove(os.path.join(temp_dir, file))

    if os.path.exists(temp_dir):
        os.rmdir(temp_dir)

    return rentability_table, financial_table

# --- Endpoint GET único ---
@app.get("/financials/{cnpj}")
async def get_financials(cnpj: str):
    years = [2021, 2022, 2023, 2024]
    try:
        rentability_table, financial_table = process_financial_data(cnpj, years)
        return {
            "rentability": rentability_table.to_dict(orient="records"),
            "financials": financial_table.to_dict(orient="records")
        }
    except Exception as e:
        return {"error": f"Erro ao processar dados: {str(e)}"}

# --- Modelo para POST /overview ---
class CNPJList(BaseModel):
    cnpjs: List[str]

# --- Endpoint POST para múltiplos CNPJs ---
@app.post("/overview")
async def overview(data: CNPJList):
    years = [2021, 2022, 2023, 2024]
    results = {}
    for cnpj in data.cnpjs:
        try:
            rentability, financials = process_financial_data(cnpj, years)
            results[cnpj] = {
                "rentability": rentability.to_dict(orient="records"),
                "financials": financials.to_dict(orient="records")
            }
        except Exception as e:
            results[cnpj] = {"error": f"Erro: {str(e)}"}
    return results
