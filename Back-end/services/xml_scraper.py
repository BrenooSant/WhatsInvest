import traceback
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

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

TICKER_TO_CNPJ = {
    "TTEN3": "94.813.102/0001-70",
"AERI3": "12.528.708/0001-07",
"AGXY3": "21.240.146/0001-84",
"ALLD3": "20.247.322/0001-47",
"ALPA3": "61.079.117/0001-05",
"ALPA4": "61.079.117/0001-05",
"AVLL3": "16.811.931/0001-00",
"ALUP11": "08.364.948/0001-38",
"ALUP3": "08.364.948/0001-38",
"ALUP4": "08.364.948/0001-38",
"ABEV3": "07.526.557/0001-00",
"AMBP3": "12.648.266/0001-24",
"ANIM3": "09.288.252/0001-32",
"ARML3": "00.242.184/0001-04",
"CRFB3": "75.315.333/0001-09",
"AURE3": "28.594.234/0001-23",
"AZUL4": "09.305.994/0001-29",
"B3SA3": "09.346.601/0001-25",
"ABCB4": "28.195.667/0001-06",
"BMGB4": "61.186.680/0001-74",
"BBDC3": "60.746.948/0001-12",
"BBDC4": "60.746.948/0001-12",
"BPAC11": "30.306.294/0001-45",
"BPAC3": "30.306.294/0001-45",
"BPAC5": "30.306.294/0001-45",
"BBAS3": "00.000.000/0001-91",
"BPAN4": "59.285.411/0001-13",
"PINE3": "62.144.175/0001-20",
"PINE4": "62.144.175/0001-20",
"SANB11": "90.400.888/0001-42",
"SANB3": "90.400.888/0001-42",
"SANB4": "90.400.888/0001-42",
"BRSR3": "92.702.067/0001-96",
"BRSR5": "92.702.067/0001-96",
"BRSR6": "92.702.067/0001-96",
"BBSE3": "17.344.597/0001-94",
"BMOB3": "09.042.817/0001-05",
"BLAU3": "58.430.828/0001-60",
"SOJA3": "10.807.374/0001-77",
"BOBR3": "50.564.053/0001-03",
"BOBR4": "50.564.053/0001-03",
"BRBI11": "10.739.356/0001-03",
"BRPR3": "06.977.751/0001-49",
"BRAP3": "03.847.461/0001-92",
"BRAP4": "03.847.461/0001-92",
"AGRO3": "07.628.528/0001-59",
"BRKM3": "42.150.391/0001-70",
"BRKM5": "42.150.391/0001-70",
"BRKM6": "42.150.391/0001-70",
"BRFS3": "01.838.723/0001-27",
"CEAB3": "45.242.914/0001-05",
"CXSE3": "22.543.331/0001-00",
"CAML3": "64.904.295/0001-03",
"CBAV3": "61.409.892/0001-73",
"CCRO3": "02.846.056/0001-97",
"AALR3": "42.771.949/0001-35",
"PCAR3": "47.508.411/0001-56",
"CMIG3": "17.155.730/0001-64",
"CMIG4": "17.155.730/0001-64",
"COCE3": "07.047.251/0001-70",
"COCE5": "07.047.251/0001-70",
"COCE6": "07.047.251/0001-70",
"FESA3": "15.141.799/0001-03",
"FESA4": "15.141.799/0001-03",
"CGAS3": "61.856.571/0001-17",
"CGAS5": "61.856.571/0001-17",
"SBSP3": "43.776.517/0001-80",
"CSMG3": "17.281.106/0001-03",
"SAPR11": "76.484.013/0001-45",
"SAPR3": "76.484.013/0001-45",
"SAPR4": "76.484.013/0001-45",
"CSNA3": "33.042.730/0001-04",
"CTNM3": "22.677.520/0001-76",
"CTNM4": "22.677.520/0001-76",
"COGN3": "02.800.026/0001-40",
"TEND3": "71.476.527/0001-35",
"CSAN3": "50.746.577/0001-15",
"CPFE3": "02.429.144/0001-93",
"CREM3": "82.641.325/0001-18",
"CSED3": "62.984.091/0001-02",
"CMIN3": "08.902.291/0001-15",
"CURY3": "08.797.760/0001-83",
"CVCB3": "10.760.260/0001-19",
"CYRE3": "73.178.600/0001-18",
"DMVF3": "12.108.897/0001-50",
"DESK3": "08.170.849/0001-15",
"DXCO3": "97.837.181/0001-47",
"DIRR3": "16.614.075/0001-00",
"DOTZ3": "10.221.279/0001-97",
"DAGB33": "11.423.623/0001-93",
"ECOR3": "04.149.454/0001-80",
"ELET3": "00.001.180/0001-26",
"ELET6": "00.001.180/0001-26",
"EMBR3": "07.689.002/0001-89",
"ENGI11": "00.864.214/0001-6",
"ENGI3": "00.864.214/0001-06",
"ENGI4": "00.864.214/0001-06",
"ENEV3": "04.423.567/0001-21",
"EGIE3": "02.474.103/0001-19",
"ENJU3": "16.922.038/0001-51",
"EQTL3": "03.220.438/0001-73",
"ESPA3": "26.659.061/0001-59",
"ALPK3": "60.537.263/0001-66",
"ETER3": "61.092.037/0001-81",
"EUCA3": "56.643.018/0001-66",
"EUCA4": "56.643.018/0001-66",
"EVEN3": "43.470.988/0001-65",
"BAUH3": "95.426.862/0001-97",
"BAUH4": "95.426.862/0001-97",
"EZTC3": "08.312.229/0001-73",
"FHER3": "22.266.175/0001-88",
"FLRY3": "60.840.055/0001-31",
"FRAS3": "88.610.126/0001-29",
"GFSA3": "01.545.826/0001-07",
"GSHP3": "08.764.621/0001-53",
"GGBR3": "33.611.500/0001-19",
"GGBR4": "33.611.500/0001-19",
"GOLL4": "06.164.253/0001-87",
"CGRA3": "92.012.467/0001-70",
"CGRA4": "92.012.467/0001-70",
"GRND3": "89.850.341/0001-60",
"GGPS3": "09.229.201/0001-30",
"GMAT3": "24.990.777/0001-09",
"VAMO3": "23.373.000/0001-32",
"GUAR3": "08.402.943/0001-52",
"HAPV3": "63.554.067/0001-98",
"HBRE3": "14.785.152/0001-51",
"HBOR3": "49.263.189/0001-02",
"HBSA3": "12.648.327/0001-53",
"MATD3": "16.676.520/0001-59",
"HOOT3": "33.200.049/0001-47",
"HOOT4": "33.200.049/0001-47",
"HYPE3": "02.932.074/0001-91",
"ROMI3": "56.720.428/0001-63",
"IFCM3": "38.456.921/0001-36",
"INTB3": "82.901.000/0001-27",
"MYPK3": "61.156.113/0001-75",
"IRBR3": "33.376.989/0001-91",
"ITUB3": "60.872.504/0001-23",
"ITUB4": "60.872.504/0001-23",
"ITSA3": "61.532.644/0001-15",
"ITSA4": "61.532.644/0001-15",
"JALL3": "02.635.522/0001-95",
"JBSS3": "02.916.265/0001-60",
"JHSF3": "08.294.224/0001-65",
"JSLG3": "52.548.435/0001-79",
"CTKA3": "82.640.558/0001-04",
"CTKA4": "82.640.558/0001-04",
"KEPL3": "91.983.056/0001-69",
"KLBN11": "89.637.490/0001-45",
"KLBN3": "89.637.490/0001-45",
"KLBN4": "89.637.490/0001-45",
"KRSA3": "13.270.520/0001-66",
"LAVV3": "26.462.693/0001-28",
"LIGT3": "03.378.521/0001-75",
"LVTC3": "05.917.486/0001-40",
"RENT3": "16.670.085/0001-55",
"LWSA3": "02.351.877/0001-52",
"LOGG3": "09.041.168/0001-10",
"LOGN3": "42.278.291/0001-24",
"AMAR3": "61.189.288/0001-89",
"LREN3": "92.754.738/0001-62",
"LPSB3": "08.078.847/0001-09",
"LUPA3": "89.463.822/0001-12",
"MDIA3": "07.206.816/0001-15",
"MGLU3": "47.960.950/0001-21",
"LEVE3": "60.476.884/0001-87",
"ESTR3": "61.082.004/0001-50",
"ESTR4": "61.082.004/0001-50",
"POMO3": "88.611.835/0001-29",
"POMO4": "88.611.835/0001-29",
"MRFG3": "03.853.896/0001-40",
"CASH3": "14.110.585/0001-07",
"MELK3": "12.181.987/0001-77",
"FRIO3": "04.821.041/0001-08",
"GOAU3": "92.690.783/0001-09",
"GOAU4": "92.690.783/0001-09",
"MILS3": "27.093.558/0001-15",
"BEEF3": "67.620.377/0001-14",
"MTRE3": "07.882.930/0001-65",
"MBLY3": "31.553.627/0001-01",
"MDNE3": "12.049.631/0001-84",
"MOVI3": "21.314.559/0001-66",
"MRVE3": "08.343.492/0001-20",
"MLAS3": "59.717.553/0001-02",
"MULT3": "07.816.890/0001-53",
"MNDL3": "88.610.191/0001-54",
"NTCO3": "71.673.990/0001-77",
"NEOE3": "01.083.200/0001-18",
"NGRD3": "10.139.870/0001-08",
"MEAL3": "17.314.329/0001-20",
"OPCT3": "09.114.805/0001-30",
"ODPV3": "58.119.199/0001-51",
"OIBR3": "76.535.764/0001-43",
"OIBR4": "76.535.764/0001-43",
"ONCO3": "12.104.241/0004-02",
"ORVR3": "11.421.994/0001-36",
"OSXB3": "09.112.685/0001-32",
"OFSA3": "20.258.278/0001-70",
"PGMN3": "06.626.253/0001-51",
"PMAM3": "60.398.369/0004-79",
"PDGR3": "02.950.811/0001-89",
"RECV3": "03.342.704/0001-30",
"PRIO3": "10.629.105/0001-68",
"PETR3": "33.000.167/0001-01",
"PETR4": "33.000.167/0001-01",
"PETZ3": "18.328.118/0001-09",
"PLPL3": "24.230.275/0001-80",
"PSSA3": "02.149.205/0001-69",
"PTBL3": "83.475.913/0001-91",
"POSI3": "81.243.735/0001-48",
"PRNR3": "18.593.815/0001-97",
"PFRM3": "45.453.214/0001-51",
"QUAL3": "11.992.680/0001-93",
"LJQQ3": "96.418.264/0218-02",
"RADL3": "61.585.865/0001-51",
"RAIZ4": "33.453.598/0001-23",
"RAPT3": "89.086.144/0001-16",
"RAPT4": "89.086.144/0001-16",
"RCSL3": "91.333.666/0001-17",
"RCSL4": "91.333.666/0001-17",
"RDOR3": "06.047.087/0001-39",
"REDE3": "61.584.140/0001-49",
"RPMG3": "33.412.081/0001-96",
"RNEW11": "08.534.605/0001-74",
"RNEW3": "08.534.605/0001-74",
"RNEW4": "08.534.605/0001-74",
"GEPA3": "02.998.301/0001-81",
"GEPA4": "02.998.301/0001-81",
"RSID3": "61.065.751/0001-80",
"RAIL3": "02.387.241/0001-60",
"STBP3": "02.762.121/0001-04",
"SCAR3": "29.780.061/0001-09",
"SMTO3": "51.466.860/0001-56",
"SLED3": "60.500.139/0001-26",
"SLED4": "60.500.139/0001-26",
"SHUL3": "84.693.183/0001-68",
"SHUL4": "84.693.183/0001-68",
"SEQL3": "01.599.101/0001-93",
"SEER3": "04.986.320/0001-13",
"SIMH3": "07.415.333/0001-20",
"SLCE3": "89.096.457/0001-55",
"SMFT3": "07.594.978/0001-78",
"SGPS3": "07.718.269/0001-57",
"SUZB3": "16.404.287/0001-55",
"SHOW3": "02.860.694/0001-62",
"TASA3": "92.781.335/0001-02",
"TASA4": "92.781.335/0001-02",
"TRAD3": "26.345.998/0001-50",
"TECN3": "09.295.063/0001-97",
"TCSA3": "08.065.557/0001-12",
"TGMA3": "02.351.144/0001-18",
"TEKA3": "82.636.986/0001-55",
"TEKA4": "82.636.986/0001-55",
"VIVT3": "02.558.157/0001-62",
"TOTS3": "53.113.791/0001-22",
"TFCO4": "59.418.806/0001-47",
"TAEE11": "07.859.971/0001-30",
"TAEE3": "07.859.971/0001-30",
"TAEE4": "07.859.971/0001-30",
"TRIS3": "08.811.643/0001-27",
"TPIS3": "03.014.553/0001-91",
"TUPY3": "84.683.374/0001-49",
"UGPA3": "33.256.439/0001-39",
"UCAS3": "90.441.460/0001-48",
"FIQE3": "02.255.187/0001-08",
"UNIP3": "33.958.695/0001-78",
"UNIP5": "33.958.695/0001-78",
"UNIP6": "33.958.695/0001-78",
"USIM3": "60.894.730/0001-05",
"USIM5": "60.894.730/0001-05",
"USIM6": "60.894.730/0001-05",
"VALE3": "33.592.510/0001-54",
"VLID3": "33.113.309/0001-47",
"VBBR3": "34.274.233/0001-02",
"VITT3": "45.365.558/0001-09",
"VIVA3": "33.839.910/0001-11",
"VVEO3": "12.420.164/0001-57",
"VULC3": "50.926.955/0001-42",
"WEGE3": "84.429.695/0001-11",
"WEST3": "14.776.142/0001-50",
"WHRL3": "59.105.999/0001-86",
"WHRL4": "59.105.999/0001-86",
"WIZC3": "42.278.473/0001-03",
"YDUQ3": "08.807.432/0001-10",
"ZAMP3": "13.574.594/0001-96",
}

CVM_URLS = [
    ("https://dados.cvm.gov.br/dados/CIA_ABERTA/DOC/DFP/DADOS/dfp_cia_aberta_2021.zip", 2021),
    ("https://dados.cvm.gov.br/dados/CIA_ABERTA/DOC/DFP/DADOS/dfp_cia_aberta_2022.zip", 2022),
    ("https://dados.cvm.gov.br/dados/CIA_ABERTA/DOC/DFP/DADOS/dfp_cia_aberta_2023.zip", 2023),
    ("https://dados.cvm.gov.br/dados/CIA_ABERTA/DOC/DFP/DADOS/dfp_cia_aberta_2024.zip", 2024),
]

TEMP_DIR = "temp_cvm_files"

class DREDetalhado(BaseModel):
    ano: int
    receita_liquida: str
    custos: str
    resultado_bruto: str
    margem_bruta: str
    despesas_operacionais: str
    resultado_operacional: str
    margem_operacional: str
    resultado_financeiro: str
    ir_csll: str
    operacoes_descontinuadas: str
    lucro_liquido: str
    margem_liquida: str

class FinancialData(BaseModel):
    Ano: str
    Receita_Liquida: str
    Lucro_Liquido: str
    ROE: float
    Ativos_Totais: str
    NOPAT: str
    ROA: float
    ROIC: float

class CapitalStructureData(BaseModel):
    ano: int
    patrimonio_liquido: str
    disponibilidades: str
    divida_bruta: str
    divida_liquida: str
    divida_bruta_pl: str
    divida_liquida_ebitda: str
    exigivel_financeiro: str
    exigivel_curto_prazo: str

class FluxoCaixaData(BaseModel):
    ano: int
    fco: str
    fci: str
    fcf: str
    fct: str
    fcl: str
    fci_ll: str
    capex: str
    capex_ll: str
    capex_fco: str


def normalize_cnpj(cnpj: str) -> str:
    return ''.join(filter(str.isdigit, cnpj))

def format_currency(value: float) -> str:
    if value == 0:
        return "N/A"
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
        dre_company = dre_df[dre_df['CNPJ_CIA'] == cnpj]
        bpa_company = bpa_df[bpa_df['CNPJ_CIA'] == cnpj]
        print(f"CNPJ buscado: {cnpj}")
        print(f"DRE rows: {len(dre_company)}, BPA rows: {len(bpa_company)}")

        if dre_company.empty or bpa_company.empty:
            print(f"Nenhum dado encontrado para CNPJ {cnpj} no ano {year}")
            return None

        if 'ORDEM_EXERC' in dre_company.columns and 'ORDEM_EXERC' in bpa_company.columns:
            dre_company = dre_company[dre_company['ORDEM_EXERC'] == 'ÚLTIMO']
            bpa_company = bpa_company[bpa_company['ORDEM_EXERC'] == 'ÚLTIMO']
            print(f"Filtrado por ORDEM_EXERC='ÚLTIMO': DRE rows={len(dre_company)}, BPA rows={len(bpa_company)}")

        receita_row = dre_company[dre_company['DS_CONTA'].str.contains("receita", case=False, na=False)]
        lucro_row = dre_company[dre_company['DS_CONTA'].str.contains("lucro", case=False, na=False)]
        pl_row = bpa_company[bpa_company['DS_CONTA'].str.contains("patrimônio", case=False, na=False)]
        ativos_row = bpa_company[bpa_company['DS_CONTA'].str.contains("ativo total", case=False, na=False)]
        operacional_row = dre_company[dre_company['DS_CONTA'].str.contains(
            "resultado operacional|lucro operacional|resultado antes do resultado financeiro|lucro antes do resultado financeiro e tributos|resultado operacional líquido|lucro antes das despesas financeiras",
            case=False, na=False
        )]

        receita = receita_row['VL_CONTA'].iloc[0] if not receita_row.empty else 0
        lucro = lucro_row['VL_CONTA'].iloc[0] if not lucro_row.empty else 0
        pl = pl_row['VL_CONTA'].iloc[0] if not pl_row.empty else 1
        ativos = ativos_row['VL_CONTA'].iloc[0] if not ativos_row.empty else 1
        operacional = operacional_row['VL_CONTA'].iloc[0] if not operacional_row.empty else 0

        # Calcular NOPAT (lucro operacional após impostos)
        ir_csll_row = dre_company[dre_company['DS_CONTA'].str.contains("imposto de renda|contribuição social|ir e csll", case=False, na=False)]
        ir_csll = ir_csll_row['VL_CONTA'].iloc[0] if not ir_csll_row.empty else 0
        nopat = operacional - ir_csll if operacional != 0 else 0

        roe = (lucro / pl) * 100 if pl != 0 else 0
        roa = (lucro / ativos) * 100 if ativos != 0 else 0
        roic = (nopat / (pl + ativos - pl)) * 100 if (pl + ativos - pl) != 0 else 0

        return FinancialData(
            Ano=str(year),
            Receita_Liquida=format_currency(receita),
            Lucro_Liquido=format_currency(lucro),
            ROE=round(roe, 2),
            Ativos_Totais=format_currency(ativos),
            NOPAT=format_currency(nopat),
            ROA=round(roa, 2),
            ROIC=round(roic, 2)
        )
    except Exception as e:
        print(f"Erro ao processar dados para {cnpj} no ano {year}: {str(e)}")
        return None

def process_capital_structure_data(cnpj: str, year: int, dre_df: pd.DataFrame, bpa_df: pd.DataFrame) -> Optional[CapitalStructureData]:
    try:
        dre_company = dre_df[dre_df['CNPJ_CIA'] == cnpj]
        bpa_company = bpa_df[bpa_df['CNPJ_CIA'] == cnpj]
        
        if dre_company.empty or bpa_company.empty:
            return None

        # BPA
        pl = bpa_company[bpa_company['DS_CONTA'].str.contains("patrimônio líquido", case=False, na=False)]['VL_CONTA'].sum()
        disponibilidades = bpa_company[bpa_company['DS_CONTA'].str.contains("caixa|disponibilidades", case=False, na=False)]['VL_CONTA'].sum()
        exigivel_financeiro = bpa_company[bpa_company['DS_CONTA'].str.contains("empréstimos|financiamentos", case=False, na=False)]['VL_CONTA'].sum()
        exigivel_curto_prazo = bpa_company[bpa_company['DS_CONTA'].str.contains("passivo circulante", case=False, na=False)]['VL_CONTA'].sum()

        # Dívida Bruta = Empréstimos + Financiamentos
        divida_bruta = exigivel_financeiro
        divida_liquida = divida_bruta - disponibilidades

        # EBITDA do DRE
        ebitda_row = dre_company[dre_company['DS_CONTA'].str.contains("ebitda", case=False, na=False)]
        ebitda = ebitda_row['VL_CONTA'].iloc[0] if not ebitda_row.empty else 1  # evitar divisão por zero

        # Cálculos
        divida_bruta_pl = divida_bruta / pl if pl != 0 else 0
        divida_liq_ebitda = divida_liquida / ebitda if ebitda != 0 else 0

        return CapitalStructureData(
            ano=year,
            patrimonio_liquido=format_currency(pl),
            disponibilidades=format_currency(disponibilidades),
            divida_bruta=format_currency(divida_bruta),
            divida_liquida=format_currency(divida_liquida),
            divida_bruta_pl=f"{divida_bruta_pl:.2f}",
            divida_liquida_ebitda=f"{divida_liq_ebitda:.2f}",
            exigivel_financeiro=format_currency(exigivel_financeiro),
            exigivel_curto_prazo=format_currency(exigivel_curto_prazo),
        )
    except Exception as e:
        print(f"Erro ao processar estrutura de capital para {cnpj} no ano {year}: {str(e)}")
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

@app.get("/financials/{cnpj}")
async def get_financials(cnpj: str):
    normalized_cnpj = normalize_cnpj(cnpj)
    print(f"Buscando dados financeiros para CNPJ: {normalized_cnpj}")
    if normalized_cnpj not in [normalize_cnpj(c) for c in TICKER_TO_CNPJ.values()]:
        print(f"CNPJ {normalized_cnpj} não encontrado na base")
        raise HTTPException(status_code=404, detail="CNPJ não encontrado na base")
    
    os.makedirs(TEMP_DIR, exist_ok=True)
    financials = []
    
    for url, _ in CVM_URLS:
        year = url.split('_')[-2]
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
    
    return financials

def extrair_dre_detalhado(cnpj: str, year: int, dre_df: pd.DataFrame) -> Optional[DREDetalhado]:
    dre_df = dre_df[dre_df['CNPJ_CIA'] == cnpj]
    if dre_df.empty:
        print(f"Nenhum dado DRE encontrado para CNPJ {cnpj} no ano {year}")
        return None

    print(f"Contas disponíveis para CNPJ {cnpj} no ano {year}: {dre_df['DS_CONTA'].unique().tolist()}")

    contas = {
        "receita_liquida": ["receita"],
        "custos": ["custo", "custos"],
        "resultado_bruto": ["resultado bruto"],
        "despesas_operacionais": ["despesa operacional", "despesas operacionais"],
        "resultado_operacional": [
            "resultado operacional",
            "lucro operacional",
            "resultado antes do resultado financeiro",
            "lucro antes do resultado financeiro e tributos",
            "resultado operacional líquido",
            "lucro antes das despesas financeiras"
        ],
        "resultado_financeiro": ["resultado financeiro"],
        "ir_csll": ["imposto de renda", "contribuição social", "ir e csll"],
        "operacoes_descontinuadas": ["operações descontinuadas"],
        "lucro_liquido": ["lucro"],
    }

    valores = {}
    for chave, termos in contas.items():
        for termo in termos:
            linha = dre_df[dre_df['DS_CONTA'].str.contains(termo, case=False, na=False)]
            if not linha.empty:
                valores[chave] = linha['VL_CONTA'].iloc[0]
                print(f"Encontrado {chave} para '{termo}': {valores[chave]}")
                break
        else:
            valores[chave] = 0
            print(f"Nenhum dado encontrado para {chave} usando termos: {termos}")

    receita = valores.get("receita_liquida", 0)
    resultado_bruto = valores.get("resultado_bruto", 0)
    resultado_operacional = valores.get("resultado_operacional", 0)
    lucro_liquido = valores.get("lucro_liquido", 0)

    margem_bruta = "N/A" if receita == 0 else f"{(resultado_bruto / receita * 100):.2f}%"
    margem_operacional = "N/A" if receita == 0 or resultado_operacional == 0 else f"{(resultado_operacional / receita * 100):.2f}%"
    margem_liquida = "N/A" if receita == 0 else f"{(lucro_liquido / receita * 100):.2f}%"

    return DREDetalhado(
        ano=year,
        receita_liquida=format_currency(valores.get("receita_liquida", 0)),
        custos=format_currency(valores.get("custos", 0)),
        resultado_bruto=format_currency(resultado_bruto),
        margem_bruta=margem_bruta,
        despesas_operacionais=format_currency(valores.get("despesas_operacionais", 0)),
        resultado_operacional=format_currency(resultado_operacional),
        margem_operacional=margem_operacional,
        resultado_financeiro=format_currency(valores.get("resultado_financeiro", 0)),
        ir_csll=format_currency(valores.get("ir_csll", 0)),
        operacoes_descontinuadas=format_currency(valores.get("operacoes_descontinuadas", 0)),
        lucro_liquido=format_currency(lucro_liquido),
        margem_liquida=margem_liquida
    )

@app.get("/dre_detalhado/{cnpj}", response_model=List[DREDetalhado])
async def get_dre_detalhado(cnpj: str):

    normalized_cnpj = normalize_cnpj(cnpj)
    print(f"Buscando DRE detalhado para CNPJ: {normalized_cnpj}")
    if normalized_cnpj not in [normalize_cnpj(c) for c in TICKER_TO_CNPJ.values()]:
        print(f"CNPJ {normalized_cnpj} não encontrado na base")
        raise HTTPException(status_code=404, detail="CNPJ não encontrado na base")
    
    os.makedirs(TEMP_DIR, exist_ok=True)
    dre_detalhado_list = []
    
    for url, _ in CVM_URLS:
        year = url.split('_')[-2]
        print(f"Processando URL: {url} (Ano: {year})")
        download_and_extract(url, TEMP_DIR)
        
        try:
            dre_file, _ = find_csv_files(TEMP_DIR, year)
            if not dre_file:
                print(f"Arquivo DRE não encontrado para o ano {year}")
                continue
                
            dre_df = pd.read_csv(dre_file, sep=';', encoding='latin1')
            dre_df['CNPJ_CIA'] = dre_df['CNPJ_CIA'].apply(normalize_cnpj)
            
            if 'DT_FIM_EXERC' in dre_df.columns:
                dre_df['DT_FIM_EXERC'] = pd.to_datetime(dre_df['DT_FIM_EXERC'], errors='coerce')
                dre_df['ANO_EXERC'] = dre_df['DT_FIM_EXERC'].dt.year
                
                for year_exerc in dre_df['ANO_EXERC'].dropna().unique():
                    year_exerc = int(year_exerc)
                    if year_exerc == 2020:
                        print(f"Ignorando ano 2020 para CNPJ {normalized_cnpj}")
                        continue
                    print(f"Processando ano de exercício: {year_exerc}")
                    dre_year_df = dre_df[dre_df['ANO_EXERC'] == year_exerc]
                    
                    dre_data = extrair_dre_detalhado(normalized_cnpj, year_exerc, dre_year_df)
                    if dre_data:
                        if not any(d.ano == year_exerc for d in dre_detalhado_list):
                            dre_detalhado_list.append(dre_data)
                    else:
                        print(f"Nenhum dado DRE encontrado para {normalized_cnpj} em {year_exerc}")
            else:
                year_int = int(year)
                if year_int == 2020:
                    print(f"Ignorando ano 2020 (fallback) para CNPJ {normalized_cnpj}")
                    continue
                print(f"DT_FIM_EXERC não disponível, usando ano da URL: {year}")
                dre_data = extrair_dre_detalhado(normalized_cnpj, year_int, dre_df)
                if dre_data and not any(d.ano == year_int for d in dre_detalhado_list):
                    dre_detalhado_list.append(dre_data)
                
        except Exception as e:
            print(f"Erro ao processar URL {url}: {str(e)}")
        finally:
            if os.path.exists(TEMP_DIR):
                shutil.rmtree(TEMP_DIR, ignore_errors=True)
    
    if not dre_detalhado_list:
        print(f"Nenhum dado DRE detalhado encontrado para CNPJ {normalized_cnpj}")
        raise HTTPException(status_code=404, detail="Dados DRE detalhados não encontrados")
    
    dre_detalhado_list.sort(key=lambda x: x.ano)
    return dre_detalhado_list

@app.get("/estrutura_capital/{cnpj}", response_model=List[CapitalStructureData])
async def get_capital_structure(cnpj: str):
    normalized_cnpj = normalize_cnpj(cnpj)
    if normalized_cnpj not in [normalize_cnpj(c) for c in TICKER_TO_CNPJ.values()]:
        raise HTTPException(status_code=404, detail="CNPJ não encontrado na base")

    os.makedirs(TEMP_DIR, exist_ok=True)
    estrutura = []

    for url, _ in CVM_URLS:
        year = url.split('_')[-2]
        download_and_extract(url, TEMP_DIR)

        try:
            dre_file, bpa_file = find_csv_files(TEMP_DIR, year)
            if not dre_file or not bpa_file:
                continue

            dre_df = pd.read_csv(dre_file, sep=';', encoding='latin1')
            bpa_df = pd.read_csv(bpa_file, sep=';', encoding='latin1')

            dre_df['CNPJ_CIA'] = dre_df['CNPJ_CIA'].apply(normalize_cnpj)
            bpa_df['CNPJ_CIA'] = bpa_df['CNPJ_CIA'].apply(normalize_cnpj)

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
        except Exception as e:
            print(f"Erro ao processar estrutura de capital: {str(e)}")
        finally:
            if os.path.exists(TEMP_DIR):
                shutil.rmtree(TEMP_DIR, ignore_errors=True)

    if not estrutura:
        raise HTTPException(status_code=404, detail="Dados de estrutura de capital não encontrados")

    estrutura.sort(key=lambda x: x.ano)
    return estrutura

@app.get("/fluxo_caixa/{cnpj}", response_model=List[FluxoCaixaData])
async def get_fluxo_caixa(cnpj: str):
    normalized_cnpj = normalize_cnpj(cnpj)
    print(f"[DEBUG] Recebido CNPJ: {cnpj} -> Normalizado: {normalized_cnpj}")

    # Verifica se CNPJ está na base
    if normalized_cnpj not in [normalize_cnpj(c) for c in TICKER_TO_CNPJ.values()]:
        print(f"[DEBUG] CNPJ {normalized_cnpj} não está na base TICKER_TO_CNPJ")
        raise HTTPException(status_code=404, detail="CNPJ não encontrado na base")

    os.makedirs(TEMP_DIR, exist_ok=True)
    resultados = []

    for url, _ in CVM_URLS:
        year_str = url.split('_')[-2]
        print(f"[DEBUG] Processando URL: {url} (ano: {year_str})")

        try:
            download_and_extract(url, TEMP_DIR)
            arquivos_extraidos = os.listdir(TEMP_DIR)
            print(f"[DEBUG] Arquivos extraídos: {arquivos_extraidos}")

            dfc_path = None
            for f in arquivos_extraidos:
                if 'dfc_con' in f.lower() and year_str in f and f.endswith('.csv'):
                    dfc_path = os.path.join(TEMP_DIR, f)
                    break

            if not dfc_path:
                print(f"[DEBUG] Arquivo DFC não encontrado para ano {year_str}")
                continue

            # Tentar diferentes separadores e codificações
            try:
                dfc_df = pd.read_csv(dfc_path, sep=';', encoding='latin1')
            except Exception as e:
                print(f"[DEBUG] Falha ao ler CSV com sep=';' e encoding='latin1': {str(e)}")
                try:
                    dfc_df = pd.read_csv(dfc_path, sep=',', encoding='utf-8')
                    print(f"[DEBUG] Sucesso ao ler CSV com sep=',' e encoding='utf-8'")
                except Exception as e:
                    print(f"[ERROR] Falha ao ler CSV com sep=',' e encoding='utf-8': {str(e)}")
                    print(f"[ERROR] Traceback: {traceback.format_exc()}")
                    continue

            dfc_df['CNPJ_CIA'] = dfc_df['CNPJ_CIA'].apply(normalize_cnpj)
            print(f"[DEBUG] Colunas do DFC: {dfc_df.columns.tolist()}")

            dfc_filtrado = dfc_df[dfc_df['CNPJ_CIA'] == normalized_cnpj]
            print(f"[DEBUG] Linhas no DFC para CNPJ {normalized_cnpj}: {len(dfc_filtrado)}")

            if dfc_filtrado.empty:
                print(f"[DEBUG] Sem dados no DFC para o ano {year_str} e CNPJ {normalized_cnpj}")
                continue

            print(f"[DEBUG] Contas disponíveis em DS_CONTA: {dfc_filtrado['DS_CONTA'].unique().tolist()}")

            if 'DT_FIM_EXERC' in dfc_filtrado.columns:
                dfc_filtrado['DT_FIM_EXERC'] = pd.to_datetime(dfc_filtrado['DT_FIM_EXERC'], errors='coerce')
                dfc_filtrado['ANO_EXERC'] = dfc_filtrado['DT_FIM_EXERC'].dt.year
                anos = dfc_filtrado['ANO_EXERC'].dropna().unique()
                print(f"[DEBUG] Anos encontrados em DT_FIM_EXERC: {anos}")
            else:
                anos = [int(year_str)]
                print(f"[DEBUG] DT_FIM_EXERC não disponível, usando ano da URL: {year_str}")

            for ano in anos:
                dfc_ano = dfc_filtrado[dfc_filtrado['ANO_EXERC'] == ano]
                print(f"[DEBUG] Processando ano: {ano}, linhas: {len(dfc_ano)}")

                def get_val(termos):
                    for termo in termos:
                        row = dfc_ano[dfc_ano['DS_CONTA'].str.contains(termo, case=False, na=False)]
                        if not row.empty:
                            valor = row['VL_CONTA'].iloc[0]
                            print(f"[DEBUG] Encontrado '{termo}' com valor: {valor}")
                            return valor
                    print(f"[DEBUG] Nenhum valor encontrado para termos: {termos}")
                    return 0

                fco = get_val(["atividades operacionais", "fluxo de caixa das atividades operacionais"])
                fci = get_val(["atividades de investimento", "fluxo de caixa das atividades de investimento"])
                financiamento = get_val(["atividades de financiamento", "fluxo de caixa das atividades de financiamento"])
                capex = get_val(["aquisição de imobilizado", "compra de imobilizado", "investimentos em imobilizado"])
                
                lucro = 0
                for termo in ["lucro líquido", "lucro liquido", "lucro líquido consolidado"]:
                    row = dfc_ano[dfc_ano['DS_CONTA'].str.contains(termo, case=False, na=False)]
                    if not row.empty:
                        lucro = row['VL_CONTA'].iloc[0]
                        print(f"[DEBUG] Lucro encontrado para '{termo}': {lucro}")
                        break
                    else:
                        print(f"[DEBUG] Lucro não encontrado para '{termo}'")

                fcf = fco + fci
                fct = fco + fci + financiamento
                fcl = fco - capex

                def safe_div(a, b):
                    return f"{(a / b):.2f}" if b else "N/A"

                resultado = FluxoCaixaData(
                    ano=int(ano),
                    fco=format_currency(fco),
                    fci=format_currency(fci),
                    fcf=format_currency(fcf),
                    fct=format_currency(fct),
                    fcl=format_currency(fcl),
                    fci_ll=safe_div(fci, lucro),
                    capex=format_currency(capex),
                    capex_ll=safe_div(capex, lucro),
                    capex_fco=safe_div(capex, fco)
                )
                print(f"[DEBUG] Resultado para ano {ano}: {resultado.dict()}")
                resultados.append(resultado)

        except Exception as e:
            print(f"[ERROR] Erro ao processar fluxo de caixa URL {url}: {str(e)}")
            print(f"[ERROR] Traceback: {traceback.format_exc()}")
        finally:
            if os.path.exists(TEMP_DIR):
                shutil.rmtree(TEMP_DIR, ignore_errors=True)

    if not resultados:
        print(f"[DEBUG] Nenhum resultado encontrado para o CNPJ {normalized_cnpj}")
        return []

    resultados_ordenados = sorted(resultados, key=lambda x: x.ano)
    print(f"[DEBUG] Resultados finais: {len(resultados_ordenados)} anos")
    for res in resultados_ordenados:
        print(f"[DEBUG] Ano {res.ano}: {res.dict()}")
    return resultados_ordenados
