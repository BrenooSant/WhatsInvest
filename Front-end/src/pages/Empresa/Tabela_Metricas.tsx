import React, { useEffect, useState, useCallback } from "react";
import axios from "axios";
import { useTheme } from "../../ThemeContext";

interface MetricData {
  ano: number;
  lpa: string;
  vpa: string;
  ebitda: string;
  marg_ebitda: string;
  roe: string;
  roa: string;
  roic: string;
  div_payout: string;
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
    try {
      const brapiResponse = await axios.get(
        `https://brapi.dev/api/quote/${ticker}?modules=financialData,defaultKeyStatistics,incomeStatementHistory,balanceSheetHistory&token=${BRAPI_TOKEN}`,
        { timeout: 10000 }
      );
      const metrics = brapiResponse.data.results?.[0];
      if (!metrics) throw new Error("Nenhum dado retornado pela Brapi para o ticker fornecido.");

      const cvmResponse = await axios.get(`${BACKEND_URL}/financials/${cnpj}`);
      const cvmData = cvmResponse.data;

      const anosDesejados = [2021, 2022, 2023, 2024];
      const historicalMetrics: Record<number, any> = {};

      anosDesejados.forEach((year) => {
        const incomeStatement = metrics.incomeStatementHistory?.quarterly?.find(
          (i: any) => new Date(i.date).getFullYear() === year
        );
        const balanceSheet = metrics.balanceSheetHistory?.quarterly?.find(
          (b: any) => new Date(b.date).getFullYear() === year
        );

        const preco_acao = metrics.regularMarketPrice || 1;

        historicalMetrics[year] = {
          ano: year,
          preco_acao,
          lpa: Number(metrics.financialData?.earningsPerShare || incomeStatement?.earningsPerShare || 0),
          vpa: Number(metrics.financialData?.bookValuePerShare || balanceSheet?.bookValuePerShare || 0),
          ebitda: Number(metrics.financialData?.ebitda || incomeStatement?.ebitda || 0),
          marg_ebitda: Number(metrics.financialData?.ebitdaMargin || incomeStatement?.ebitdaMargin || 0),
          roe: Number(metrics.financialData?.returnOnEquity || balanceSheet?.returnOnEquity || 0) * 100,
          roa: 0, // será preenchido com dados do CVM
          roic: Number(metrics.defaultKeyStatistics?.returnOnCapitalEmployed || 0) * 100,
          div_payout: Number(metrics.financialData?.dividendPayoutRatio || 0) * 100,
        };
      });

      cvmData.forEach((item: any) => {
        const year = parseInt(item.Ano);
        if (historicalMetrics[year]) {
          const lucro_liquido = parseFloat(item.Lucro_Liquido?.replace("R$ ", "").replace(/\./g, "").replace(",", ".")) || 0;
          const ativos_totais = parseFloat(item.Ativos_Totais?.replace("R$ ", "").replace(/\./g, "").replace(",", ".")) || 1;
          historicalMetrics[year].roa = (lucro_liquido / ativos_totais) * 100 || 0;
        }
      });

      const formattedData = Object.values(historicalMetrics).map((item: any) => ({
        ano: item.ano,
        lpa: item.lpa.toFixed(2),
        vpa: item.vpa.toFixed(2),
        ebitda: `R$ ${item.ebitda.toFixed(2).replace(".", ",")}`,
        marg_ebitda: `${item.marg_ebitda.toFixed(2)}%`,
        roe: `${item.roe.toFixed(2)}%`,
        roa: `${item.roa.toFixed(2)}%`,
        roic: `${item.roic.toFixed(2)}%`,
        div_payout: `${item.div_payout.toFixed(2)}%`,
      }));

      setData(formattedData.sort((a, b) => a.ano - b.ano));
    } catch (err: any) {
      setError(`Erro ao carregar métricas: ${err.message}`);
      console.error("Erro na requisição de métricas:", err);
    } finally {
      setLoading(false);
    }
  }, [ticker, cnpj]);

  useEffect(() => {
    fetchMetrics();
  }, [fetchMetrics]);

  const metricas = [
    { nome: "LPA", chave: "lpa" },
    { nome: "VPA", chave: "vpa" },
    { nome: "EBITDA", chave: "ebitda" },
    { nome: "Margem EBITDA", chave: "marg_ebitda" },
    { nome: "ROE", chave: "roe" },
    { nome: "ROA", chave: "roa" },
    { nome: "ROIC", chave: "roic" },
    { nome: "Div. Payout", chave: "div_payout" },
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
