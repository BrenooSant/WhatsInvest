# data_processor.py
import pandas as pd
from typing import Optional, List
from models import FinancialData, DREDetalhado, CapitalStructureData, FluxoCaixaData
from utils import format_currency
from utils import buscar_valor

def calcular_metricas(cnpj: str, ano: int, dre_df: pd.DataFrame, bpa_df: pd.DataFrame) -> Optional[dict]:
    ebitda = buscar_valor(dre_df, ["EBITDA"], ano)
    lucro = buscar_valor(dre_df, ["Lucro Líquido"], ano)
    dividendos = buscar_valor(dre_df, ["Dividendo"], ano)
    receita = buscar_valor(dre_df, ["Receita Líquida"], ano)
    ativos = buscar_valor(bpa_df, ["Ativo Total"], ano)
    passivos = buscar_valor(bpa_df, ["Passivo Total"], ano)
    pl = buscar_valor(bpa_df, ["Patrimônio Líquido"], ano)


    # Cálculos
    margem_ebitda = (ebitda / receita * 100) if receita else 0
    roa = (lucro / ativos * 100) if ativos else 0
    roe = (lucro / pl * 100) if pl else 0
    roic = ((lucro * 0.75) / (ativos - passivos) * 100) if ativos and passivos else 0
    div_payout = (dividendos / lucro * 100) if lucro else 0

    return {
        "ano": ano,
        "ebitda": ebitda,
        "marg_ebitda": margem_ebitda,
        "roe": roe,
        "roa": roa,
        "roic": roic,
        "div_payout": div_payout
    }



from utils import buscar_valor, format_currency

def extrair_ativos_personalizados(cnpj: str, ano: int, bpa_df) -> dict:
    contas_desejadas = [
        "Ativo Total",
        "Ativo Circulante",
        "Caixa",
        "Securitização de recebíveis",
        "Estoques",
        "Ativo Não Circulante",
        "Imobilizado",
        "Intangível",
        "Adiantamento a fornecedores",
        "Depósitos Judiciais e Empréstimo Compulsórios",
    ]

    resultado = {"ano": ano}
    for conta in contas_desejadas:
        valor = buscar_valor([bpa_df], conta, ano)
        resultado[conta] = format_currency(valor)

    return resultado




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

def process_capital_structure_data(cnpj: str, year: int, dre_df: pd.DataFrame, bpa_df: pd.DataFrame) -> Optional[CapitalStructureData]:
    try:
        dre_company = dre_df[dre_df['CNPJ_CIA'] == cnpj]
        bpa_company = bpa_df[bpa_df['CNPJ_CIA'] == cnpj]
        
        if dre_company.empty or bpa_company.empty:
            return None

        pl = bpa_company[bpa_company['DS_CONTA'].str.contains("patrimônio líquido", case=False, na=False)]['VL_CONTA'].sum()
        disponibilidades = bpa_company[bpa_company['DS_CONTA'].str.contains("caixa|disponibilidades", case=False, na=False)]['VL_CONTA'].sum()
        exigivel_financeiro = bpa_company[bpa_company['DS_CONTA'].str.contains("empréstimos|financiamentos", case=False, na=False)]['VL_CONTA'].sum()
        exigivel_curto_prazo = bpa_company[bpa_company['DS_CONTA'].str.contains("passivo circulante", case=False, na=False)]['VL_CONTA'].sum()

        divida_bruta = exigivel_financeiro
        divida_liquida = divida_bruta - disponibilidades

        ebitda_row = dre_company[dre_company['DS_CONTA'].str.contains("ebitda", case=False, na=False)]
        ebitda = ebitda_row['VL_CONTA'].iloc[0] if not ebitda_row.empty else 1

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

def process_fluxo_caixa_data(cnpj: str, year: int, dfc_df: pd.DataFrame) -> Optional[FluxoCaixaData]:
    try:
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
                    return valor
            print(f"Nenhum valor encontrado para termos: {termos}")
            return 0

        fco = get_val(["atividades operacionais", "fluxo de caixa das atividades operacionais"])
        fci = get_val(["atividades de investimento", "fluxo de caixa das atividades de investimento"])
        financiamento = get_val(["atividades de financiamento", "fluxo de caixa das atividades de financiamento"])
        capex = get_val(["aquisição de imobilizado", "compra de imobilizado", "investimentos em imobilizado"])

        lucro = 0
        for termo in ["lucro líquido", "lucro liquido", "lucro líquido consolidado"]:
            row = dfc_filtrado[dfc_filtrado['DS_CONTA'].str.contains(termo, case=False, na=False)]
            if not row.empty:
                lucro = row['VL_CONTA'].iloc[0]
                print(f"Lucro encontrado para '{termo}': {lucro}")
                break
            else:
                print(f"Lucro não encontrado para '{termo}'")

        fcf = fco + fci
        fct = fco + fci + financiamento
        fcl = fco - capex

        def safe_div(a, b):
            return f"{(a / b):.2f}" if b else "N/A"

        return FluxoCaixaData(
            ano=year,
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
    except Exception as e:
        print(f"Erro ao processar fluxo de caixa para {cnpj} no ano {year}: {str(e)}")
        return None