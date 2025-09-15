# data_processor.py
import os
from fastapi import HTTPException, logger
import requests
import pandas as pd
from typing import Dict, Optional, List, Union
from models import FinancialData, DREDetalhado, CapitalStructureData, FluxoCaixaData, PassivoData
from utils import buscar_valor, format_currency
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

BRAPI_TOKEN = os.getenv("VITE_BRAPI_TOKEN")
BACKEND_URL = os.getenv("VITE_BACKEND_URL")

def safe_div(numerador, denominador):
    """Divide dois números com segurança, retornando None se inválido."""
    try:
        if numerador is None or denominador is None or denominador == 0:
            return None
        return numerador / denominador
    except Exception:
        return None

def get_financials_from_backend(cnpj: str):
    try:
        url = f"{BACKEND_URL}/financials/{cnpj}"
        resp = requests.get(url)
        resp.raise_for_status()
        data = resp.json()
        if not isinstance(data, list):
            raise ValueError("Formato inesperado de dados do backend")
        return data
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao buscar dados financeiros: {str(e)}")

def get_stock_prices(ticker: str, start_year: int, end_year: int):
    try:
        headers = {"Authorization": f"Bearer {BRAPI_TOKEN}"}
        url = f"https://brapi.dev/api/quote/{ticker}?range=10y&interval=1y"
        resp = requests.get(url, headers=headers)
        resp.raise_for_status()
        data = resp.json()
        prices = {}
        if "results" in data and len(data["results"]) > 0:
            for item in data["results"][0].get("historicalData", []):
                year = pd.to_datetime(item["date"]).year
                if start_year <= year <= end_year:
                    prices[year] = float(item["closePrice"])
        return prices
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao buscar preços da ação: {str(e)}")

def calculate_all_metrics(dfs: Dict[str, pd.DataFrame], ticker: str) -> Dict[str, Union[str, float]]:
    """Calcula múltiplos e indicadores financeiros"""
    try:
        dre = getattr(dfs, "dre", pd.DataFrame())
        bpa = getattr(dfs, "bpa", pd.DataFrame())
        passivo = getattr(dfs, "passivo", pd.DataFrame())


        # Receita líquida
        receita = buscar_valor(dre, ["receita líquida de vendas e/ou serviços", "receita líquida", "receita de vendas", "receita operacional"], "valor")

        # Lucro líquido
        lucro = buscar_valor(dre, ["lucro líquido do exercício", "lucro líquido", "lucro consolidado"], "valor")

        # Patrimônio Líquido
        pl = buscar_valor(bpa, ["patrimônio líquido", "patrimonio liquido", "patrimônio líquido consolidado"], "valor")

        # Caixa / Disponibilidades
        caixa = buscar_valor(bpa, ["caixa e equivalentes de caixa", "disponibilidades"], "valor")

        # Dívida Bruta
        divida_bruta = buscar_valor(passivo, ["empréstimos e financiamentos", "financiamentos", "dívida bruta"], "valor")

        # Dívida Líquida
        divida_liquida = divida_bruta - caixa if divida_bruta is not None and caixa is not None else None

        # NOPAT (simplificação: lucro líquido após impostos)
        nopat = lucro

        # Ativos totais
        ativos = buscar_valor(bpa, ["ativo total", "ativos totais"], "valor")

        # Preço da ação (último preço BRAPI)
        try:
            url = f"https://brapi.dev/api/quote/{ticker}?token={BRAPI_TOKEN}"
            response = requests.get(url)
            response.raise_for_status()
            data = response.json()
            preco = float(data["results"][0].get("regularMarketPrice", 0.0)) if data.get("results") else 0.0
        except Exception as e:
            logger.error(f"Erro ao buscar preço BRAPI: {e}")
            preco = 0.0

        # --- Cálculos ---
        pl_pos = pl if pl and pl > 0 else None
        ativos_pos = ativos if ativos and ativos > 0 else None

        pl_ativo_val = safe_div(pl, ativos)
        roe_val = safe_div(lucro, pl)
        roa_val = safe_div(lucro, ativos)
        roic_val = safe_div(nopat, (pl or 0) + (divida_liquida or 0))

        return {
            "Preço": format_currency(preco),
            "PL/Ativos": f"{pl_ativo_val * 100:.2f}%" if pl_ativo_val is not None else "N/D",
            "ROE": f"{roe_val * 100:.2f}%" if roe_val is not None else "N/D",
            "ROA": f"{roa_val * 100:.2f}%" if roa_val is not None else "N/D",
            "ROIC": f"{roic_val * 100:.2f}%" if roic_val is not None else "N/D",
        }


    except Exception as e:
        logger.error(f"Erro em calculate_all_metrics: {e}")
        raise HTTPException(status_code=500, detail="Erro ao calcular métricas")

def process_company_data(cnpj: str, year: int, dre_df: pd.DataFrame, bpa_df: pd.DataFrame) -> Optional[FinancialData]:
    try:
        dre_company = dre_df[dre_df['CNPJ_CIA'] == cnpj]
        bpa_company = bpa_df[bpa_df['CNPJ_CIA'] == cnpj]
        logger.debug(f"CNPJ buscado: {cnpj}")
        logger.debug(f"DRE rows: {len(dre_company)}, BPA rows: {len(bpa_company)}")
        logger.debug(f"Contas DRE disponíveis: {dre_company['DS_CONTA'].unique().tolist()}")
        logger.debug(f"Contas BPA disponíveis: {bpa_company['DS_CONTA'].unique().tolist()}")

        if dre_company.empty or bpa_company.empty:
            logger.warning(f"Nenhum dado encontrado para CNPJ {cnpj} no ano {year}")
            return None

        if 'ORDEM_EXERC' in dre_company.columns and 'ORDEM_EXERC' in bpa_company.columns:
            dre_company = dre_company[dre_company['ORDEM_EXERC'] == 'ÚLTIMO']
            bpa_company = bpa_company[bpa_company['ORDEM_EXERC'] == 'ÚLTIMO']
            logger.debug(f"Filtrado por ORDEM_EXERC='ÚLTIMO': DRE rows={len(dre_company)}, BPA rows={len(bpa_company)}")
            logger.debug(f"Contas DRE após filtro: {dre_company['DS_CONTA'].unique().tolist()}")
            logger.debug(f"Contas BPA após filtro: {bpa_company['DS_CONTA'].unique().tolist()}")

        if dre_company.empty or bpa_company.empty:
            logger.warning(f"Dados vazios após filtro ORDEM_EXERC='ÚLTIMO' para CNPJ {cnpj} no ano {year}")
            return None

        receita_row = dre_company[dre_company['DS_CONTA'].str.contains(
            "receita líquida|receita de vendas|receita operacional|receita bruta",
            case=False, na=False
        )]
        lucro_row = dre_company[dre_company['DS_CONTA'].str.contains(
            "lucro líquido|lucro consolidado|lucro do exercício",
            case=False, na=False
        )]
        pl_row = bpa_company[bpa_company['DS_CONTA'].str.contains(
            "patrimônio líquido|patrimonio liquido|patrimônio líquido consolidado",
            case=False, na=False
        )]
        ativos_row = bpa_company[bpa_company['DS_CONTA'].str.contains(
            "ativo total|ativos totais",
            case=False, na=False
        )]
        operacional_row = dre_company[dre_company['DS_CONTA'].str.contains(
            "resultado operacional|lucro operacional|resultado antes do resultado financeiro|lucro antes do resultado financeiro e tributos|resultado operacional líquido|lucro antes das despesas financeiras",
            case=False, na=False
        )]

        logger.debug(f"Receita rows: {len(receita_row)}, Lucro rows: {len(lucro_row)}, PL rows: {len(pl_row)}, Ativos rows: {len(ativos_row)}, Operacional rows: {len(operacional_row)}")

        receita = receita_row['VL_CONTA'].iloc[0] if not receita_row.empty else 0
        lucro = lucro_row['VL_CONTA'].iloc[0] if not lucro_row.empty else 0
        pl = pl_row['VL_CONTA'].iloc[0] if not pl_row.empty else 1
        ativos = ativos_row['VL_CONTA'].iloc[0] if not ativos_row.empty else 1
        operacional = operacional_row['VL_CONTA'].iloc[0] if not operacional_row.empty else 0

        ir_csll_row = dre_company[dre_company['DS_CONTA'].str.contains(
            "imposto de renda|contribuição social|ir e csll",
            case=False, na=False
        )]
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
        logger.error(f"Erro ao processar dados para {cnpj} no ano {year}: {str(e)}")
        return None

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

def process_capital_structure_data(bpa_df: pd.DataFrame, bpp_df: pd.DataFrame, ano: int, dre_df: pd.DataFrame = None) -> Optional[CapitalStructureData]:
    def buscar_valor(df: pd.DataFrame, termos: list[str]) -> Optional[float]:
        for termo in termos:
            linha = df[df['DS_CONTA'].str.lower().str.contains(termo.lower(), na=False)]
            if not linha.empty:
                return linha.iloc[0]['VL_CONTA']
        return None

    # Buscar valores
    disponibilidades = buscar_valor(bpa_df, ["caixa", "disponibilidades", "caixa e equivalentes"]) or 0.0
    divida_bruta = buscar_valor(bpp_df, ["empréstimos e financiamentos", "empréstimos", "financiamentos"]) or 0.0
    divida_liquida = divida_bruta - disponibilidades
    patrimonio_liquido = buscar_valor(bpp_df, ["patrimônio líquido", "patrimonio liquido"]) or 0.0
    exigivel_curto_prazo = buscar_valor(bpp_df, ["passivo circulante", "exigível a curto prazo"]) or 0.0

    # Calcular indicadores
    div_bruta_pl = f"{(divida_bruta / patrimonio_liquido):.2f}" if patrimonio_liquido != 0 else "N/D"

    # Buscar EBITDA (se dre_df for fornecido)
    ebitda = 0.0
    if dre_df is not None:
        ebitda = buscar_valor(dre_df, ["ebitda", "lucro antes do resultado financeiro e tributos"]) or 0.0
    div_liq_ebitda = f"{(divida_liquida / ebitda):.2f}" if ebitda != 0 else "N/D"

    return CapitalStructureData(
        ano=ano,
        disponibilidades=format_currency(disponibilidades),
        divida_bruta=format_currency(divida_bruta),
        divida_liquida=format_currency(divida_liquida),
        patrimonio_liquido=format_currency(patrimonio_liquido),
        exigivel_curto_prazo=format_currency(exigivel_curto_prazo),
        div_bruta_pl=div_bruta_pl,
        div_liq_ebitda=div_liq_ebitda,
    )


def process_fluxo_caixa_data(cnpj: str, year: int, dfc_df: pd.DataFrame) -> Optional[FluxoCaixaData]:
    try:
        # Filtro por CNPJ + ano (fundamental!)
        if 'DT_FIM_EXERC' in dfc_df.columns:
            dfc_df['DT_FIM_EXERC'] = pd.to_datetime(dfc_df['DT_FIM_EXERC'], errors='coerce')
            dfc_filtrado = dfc_df[(dfc_df['CNPJ_CIA'] == cnpj) & (dfc_df['DT_FIM_EXERC'].dt.year == year)]
        else:
            dfc_filtrado = dfc_df[dfc_df['CNPJ_CIA'] == cnpj]

        if dfc_filtrado.empty:
            print(f"Sem dados no DFC para o ano {year} e CNPJ {cnpj}")
            return None

        print(f"Contas disponíveis em DS_CONTA: {dfc_filtrado['DS_CONTA'].unique().tolist()}")

        def get_val(termos):
            for termo in termos:
                row = dfc_filtrado[dfc_filtrado['DS_CONTA'].str.contains(termo, case=False, na=False)]
                if not row.empty:
                    valor = row['VL_CONTA'].iloc[0]
                    print(f"Encontrado '{termo}' com valor: {valor}")
                    return float(valor)
            print(f"Nenhum valor encontrado para termos: {termos}")
            return 0.0

        # Valores principais
        fco = get_val(["atividades operacionais", "fluxo de caixa das atividades operacionais"])
        fci = get_val(["atividades de investimento", "fluxo de caixa das atividades de investimento"])
        fcf = get_val(["atividades de financiamento", "fluxo de caixa das atividades de financiamento"])

        # CAPEX (sempre como valor absoluto)
        termos_capex = [
            'aquisição de imobilizado',
            'adições ao imobilizado',
            'investimentos em imobilizado',
            'aquisição de ativos imobilizados',
            'aquisição de ativos não circulantes',
            'investimentos em ativos não circulantes',
            'adições ao ativo intangível',
            'aquisição de intangíveis',
            'aquisição de ativos intangíveis',
            'adições ao ativo permanente',
            'adições ao imobilizado e intangível'
        ]
        capex = abs(get_val(termos_capex))

        # Lucro líquido
        lucro = 0.0
        for termo in ["lucro líquido", "lucro liquido", "lucro líquido consolidado"]:
            row = dfc_filtrado[dfc_filtrado['DS_CONTA'].str.contains(termo, case=False, na=False)]
            if not row.empty:
                lucro = float(row['VL_CONTA'].iloc[0])
                print(f"Lucro encontrado para '{termo}': {lucro}")
                break
            else:
                print(f"Lucro não encontrado para '{termo}'")

        # Cálculos derivados
        fct = fco + fci + fcf
        fcl = fco - capex

        # Função auxiliar para divisões seguras
        def safe_div(a, b, perc=False):
            if not b:
                return "N/A"
            if perc:
                return f"{(a / b * 100):.0f}%"
            return f"{(a / b):.2f}"

        return FluxoCaixaData(
            ano=year,
            fco=format_currency(fco),
            fci=format_currency(fci),
            fcf=format_currency(fcf),
            fct=format_currency(fct),
            fcl=format_currency(fcl),
            fci_ll=safe_div(fci, lucro),          # decimal
            capex=format_currency(capex),
            capex_ll=safe_div(capex, lucro),      # decimal
            capex_fco=safe_div(capex, fco, perc=True)  # percentual
        )

    except Exception as e:
        print(f"Erro ao processar fluxo de caixa para {cnpj} no ano {year}: {str(e)}")
        return None      

def extrair_patrimonio_liquido(bpp_df: pd.DataFrame) -> float:
    bpp_df_filtrado = bpp_df[
        bpp_df['DS_CONTA'].str.contains("Patrimônio Líquido Consolidado", case=False, na=False)
    ]
    if bpp_df_filtrado.empty:
        return None
    return bpp_df_filtrado['VL_CONTA'].sum()




# data_processor.py
def process_passivo_data(bpp_df: pd.DataFrame, ano: int) -> Optional[PassivoData]:
    def get_val(termos: list[str]) -> Optional[float]:
        for termo in termos:
            valor = buscar_valor(bpp_df, [termo], ano)
            if valor != 0.0:
                return valor
        return None

    circulante = get_val(["passivo circulante", "passivo circulante consolidado"])
    nao_circulante = get_val(["passivo não circulante", "passivo nao circulante", "passivo não circulante consolidado"])
    total = get_val(["passivo total", "total do passivo", "total do passivo e patrimônio líquido", "passivo total consolidado"])

    if circulante is None and nao_circulante is None and total is None:
        logger.warning(f"Nenhum dado de passivo encontrado para o ano {ano}")
        return None

    return PassivoData(
        ano=ano,
        passivo_circulante=format_currency(circulante or 0.0),
        passivo_nao_circulante=format_currency(nao_circulante or 0.0),
        passivo_total=format_currency(total or 0.0),
    )

def extrair_ativos_personalizados(cnpj: str, ano: int, bpa_df: pd.DataFrame) -> dict:
    # Dicionário: chave que o frontend espera → termo usado para buscar no BPA
    contas_desejadas = {
        "ativo_total": "ativo total",
        "ativo_circulante": "ativo circulante",
        "caixa": "caixa e equivalentes de caixa",
        "estoque": "estoques",
        "ativo_nao_circulante": "ativo não circulante",
        "imobilizado": "imobilizado",
        "intangivel": "intangível",
        "deposito_judicial": "depósito judicial",
    }

    resultado = {"ano": ano}
    for chave_front, termo_backend in contas_desejadas.items():
        valor = buscar_valor(bpa_df, [termo_backend], ano)
        resultado[chave_front] = format_currency(valor)

    return resultado


