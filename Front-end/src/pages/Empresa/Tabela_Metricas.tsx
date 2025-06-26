import React, { useEffect, useState, useCallback } from "react";
import axios from "axios";
import { useTheme } from "../../ThemeContext";

interface MetricData {
  ano: number;
  lpa: string;
  pl: string;
  vpa: string;
  pvp: string;
  pebit: string;
  pebitda: string;
  pativos: string;
  ebitda: string;
  marg_ebitda: string;
  psr: string;
  roe: string;
  roa: string;
  roic: string;
  evebit: string;
  evebitda: string;
  div_yield: string;
  div_payout: string;
  beta: string;
  valorizacao: string;
  negocios_dia: string;
  volume_diario: string;
}

type Props = {
  ticker: string;
  cnpj: string;
};

const BRAPI_TOKEN = import.meta.env.VITE_BRAPI_TOKEN;
const BACKEND_URL = import.meta.env.VITE_BACKEND_URL;

const Tabela_Metricas: React.FC<Props> = ({ ticker, cnpj }) => {
  const { isDarkMode } = useTheme();
  const [data, setData] = useState<MetricData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchMetrics = useCallback(async () => {
    console.log(`Buscando métricas para ticker: ${ticker}, CNPJ: ${cnpj}`);
    try {
      const brapiResponse = await axios.get(
        `https://brapi.dev/api/quote/${ticker}?modules=financialData,defaultKeyStatistics,incomeStatementHistory,balanceSheetHistory&dividends=true&token=${BRAPI_TOKEN}`
      );
      const metrics = brapiResponse.data.results[0];

      const cvmResponse = await axios.get(`${BACKEND_URL}/financials/${cnpj}`);

      const anosDesejados = [2021, 2022, 2023, 2024];
      console.log("metrics.financialData:", metrics.financialData);
      console.log("metrics.indicators:", metrics.indicators);
      console.log("metrics.dividends:", metrics.dividends);
      console.log("metrics.historicalData:", metrics.historicalData);

      const historicalMetrics: any = {};

      anosDesejados.forEach((year) => {
        historicalMetrics[year] = {
          ano: year,
          lpa: Number(metrics.financialData?.earningsPerShare || 0),
          pl: metrics.financialData?.priceToEarnings ?? 0,
          vpa: Number(metrics.financialData?.bookValuePerShare || 0),
          pvp: Number(metrics.financialData?.priceToBook || 0),
          pebit: Number(metrics.indicators?.priceToEbit || 0),
          pebitda: Number(metrics.indicators?.priceToEbitda || 0),
          pativos: 0,
          ebitda: Number(metrics.financialData?.ebitda || 0),
          marg_ebitda: Number(metrics.financialData?.ebitdaMargin || 0),
          psr: Number(metrics.financialData?.priceToSales || 0),
          roe: Number(metrics.financialData?.returnOnEquity || 0),
          roa: 0,
          roic: Number(metrics.indicators?.roic || 0),
          evebit: Number(metrics.indicators?.evToEbit || 0),
          evebitda: Number(metrics.indicators?.evToEbitda || 0),
          div_yield: (metrics.dividends || [])
            .filter((div: any) => new Date(div.date).getFullYear() === year)
            .reduce((sum: number, div: any) => sum + Number(div.yield || 0), 0),
          div_payout: Number(metrics.financialData?.dividendPayoutRatio || 0),
          beta: Number(metrics.indicators?.beta || 0),
          valorizacao: 0,
          negocios_dia: 0,
          volume_diario: 0,
        };
      });

      const cvmData = cvmResponse.data;
      cvmData.forEach((item: any) => {
        const year = parseInt(item.Ano);
        if (historicalMetrics[year]) {
          const lucro_liquido = parseFloat(item.Lucro_Liquido.replace("R$ ", "").replace(/\./g, "").replace(",", ".")) || 0;
          const ativos_totais = parseFloat(item.Ativos_Totais || 0) || 1;
          const preco_acao = (metrics.historicalData || []).find((h: any) => new Date(h.date).getFullYear() === year)?.close || 1;
          const num_acoes = Number(metrics.financialData?.numberOfShares || 1);
          historicalMetrics[year].pativos = (preco_acao / (ativos_totais / num_acoes)) || 0;
          historicalMetrics[year].roa = (lucro_liquido / ativos_totais * 100) || 0;
        }
      });

      const formattedData = Object.values(historicalMetrics).map((item: any) => ({
        ano: item.ano,
        lpa: item.lpa.toFixed(2),
        pl: item.pl.toFixed(2),
        vpa: item.vpa.toFixed(2),
        pvp: item.pvp.toFixed(2),
        pebit: item.pebit.toFixed(2),
        pebitda: item.pebitda.toFixed(2),
        pativos: item.pativos.toFixed(2),
        ebitda: `R$ ${item.ebitda.toFixed(2).replace(".", ",")}`,
        marg_ebitda: `${(item.marg_ebitda * 100).toFixed(2)}%`,
        psr: item.psr.toFixed(2),
        roe: `${item.roe.toFixed(2)}%`,
        roa: `${item.roa.toFixed(2)}%`,
        roic: `${item.roic.toFixed(2)}%`,
        evebit: item.evebit.toFixed(2),
        evebitda: item.evebitda.toFixed(2),
        div_yield: `${(item.div_yield * 100).toFixed(2)}%`,
        div_payout: `${(item.div_payout * 100).toFixed(2)}%`,
        beta: item.beta.toFixed(2),
        valorizacao: `${item.valorizacao.toFixed(2)}%`,
        negocios_dia: item.negocios_dia.toLocaleString("pt-BR"),
        volume_diario: `R$ ${item.volume_diario.toLocaleString("pt-BR")}`,
      }));

      setData(formattedData.sort((a, b) => a.ano - b.ano));
    } catch (err) {
      setError("Erro ao carregar métricas");
      console.error("Erro na requisição de métricas:", err);
    } finally {
      setLoading(false);
    }
  }, [ticker, cnpj]);

  useEffect(() => {
    fetchMetrics();
  }, [fetchMetrics]);

  useEffect(() => {
    console.log("Dados finais da tabela:", data);
  }, [data]);

  const metricas = [
    { nome: "LPA", chave: "lpa" },
    { nome: "P/L", chave: "pl" },
    { nome: "VPA", chave: "vpa" },
    { nome: "P/VP", chave: "pvp" },
    { nome: "P/EBIT", chave: "pebit" },
    { nome: "P/EBITDA", chave: "pebitda" },
    { nome: "P/Ativos", chave: "pativos" },
    { nome: "EBITDA", chave: "ebitda" },
    { nome: "Margem EBITDA", chave: "marg_ebitda" },
    { nome: "PSR", chave: "psr" },
    { nome: "ROE", chave: "roe" },
    { nome: "ROA", chave: "roa" },
    { nome: "ROIC", chave: "roic" },
    { nome: "EV/EBIT", chave: "evebit" },
    { nome: "EV/EBITDA", chave: "evebitda" },
    { nome: "Div. Yield", chave: "div_yield" },
    { nome: "Div. Payout", chave: "div_payout" },
    { nome: "Beta", chave: "beta" },
    { nome: "Valorização", chave: "valorizacao" },
    { nome: "Negócios/Dia", chave: "negocios_dia" },
    { nome: "Volume Diário", chave: "volume_diario" },
  ];

  const anos = data.map(item => item.ano).sort();

  if (loading) return <p className={`text-sm ${isDarkMode ? "text-gray-300" : "text-gray-500"}`}>Carregando...</p>;
  if (error) return <p className="text-red-600">{error}</p>;

  return (
    <div className={`rounded-lg shadow-md p-6 w-full max-w-6xl ${isDarkMode ? "bg-[#27413c7f] border border-gray-300 text-white" : "bg-white border-gray-300 text-black"}`}>
      <h3 className={`text-lg font-semibold mb-6 ${isDarkMode ? "text-[#fff]" : "text-black"}`}>Métricas Financeiras e de Mercado</h3>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1000px] text-center text-sm">
          <thead className={`${isDarkMode ? "bg-[none]" : "bg-gray-100"}`}>
            <tr>
              <th className={`p-4 border-b ${isDarkMode ? "border-gray-500 text-white" : "border-gray-300 text-black"}`}>Métrica</th>
              {anos.map(ano => (
                <th key={ano} className={`p-4 border-b ${isDarkMode ? "border-gray-500 text-white" : "border-gray-300 text-black"}`}>{ano}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {metricas.map((metrica, index) => (
              <tr key={metrica.chave} className={`min-h-12 ${index % 2 === 0 ? (isDarkMode ? "bg-[none]" : "bg-white") : (isDarkMode ? "bg-[none]" : "bg-gray-50")}`}>
                <td className={`p-4 border font-semibold ${isDarkMode ? "border-[#525252] text-[#fff]" : "border-gray-300 text-black"}`}>{metrica.nome}</td>
                {anos.map(ano => {
                  const item = data.find(d => d.ano === ano);
                  const valor = item ? (item as any)[metrica.chave] : "N/A";
                  return (
                    <td key={`${metrica.chave}-${ano}`} className={`p-4 border ${isDarkMode ? "border-[#525252] text-[#fff]" : "border-gray-300 text-black"}`}>
                      {valor}
                    </td>
                  );
                })}
              </tr>
            ))}
            {anos.length === 0 && (
              <tr>
                <td colSpan={metricas.length + 1} className="p-4 text-center">Nenhum dado encontrado para os anos selecionados.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Tabela_Metricas;
