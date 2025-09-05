# models.py
from pydantic import BaseModel
from typing import List, Optional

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
    disponibilidades: str
    divida_bruta: str
    divida_liquida: str
    patrimonio_liquido: str
    exigivel_curto_prazo: str
    div_bruta_pl: str
    div_liq_ebitda: str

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

class CAPEXData(BaseModel): 
    ano: int
    capex: float

class PassivoData(BaseModel):
    ano: int
    passivo_circulante: str
    passivo_nao_circulante: str
    passivo_total: str

class PatrimonioLiquidoData(BaseModel):
    ano: int
    valor: float

class AtivosPersonalizados(BaseModel):
    ano: int
    ativo_total: Optional[float]
    ativo_circulante: Optional[float]
    caixa: Optional[float]
    recebiveis: Optional[float]
    estoque: Optional[float]
    ativo_nao_circulante: Optional[float]
    imobilizado: Optional[float]
    intangivel: Optional[float]
    deposito_judicial: Optional[float]