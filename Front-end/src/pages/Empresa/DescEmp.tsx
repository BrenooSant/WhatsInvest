import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { ArrowUpRight, ArrowDownRight } from "lucide-react";
import { ResponsiveContainer, ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from "recharts";
import { useTheme } from "../../ThemeContext";
import Resumo_Exec from "./Res_Exec";
import Rentabilidade from "./Rentab";
import Tabela_Resultados from "./Tabela_Resultados";
import Tabela_Metricas from "./Tabela_Metricas"
import Tabela_Endividamento from "./Tabela_Endividamento";
import Tabela_FluxoCaixa from "./Tabela__indicadores";
import Tabela_BalancoPatrimonial from "./Tabela_BalancoPatrimonial";


interface Dividend {
  paymentDate?: string;
  rate: number;
}

interface EmpresaData {
  nome: string;
  ticker: string;
  preco: number;
  variacao: number;
  roe: number | null;
  dy: number | null;
  pl: number | null;
  ps: number | null;
  logoUrl?: string;
}

interface FinancialData {
  Ano: string;
  Receita_Liquida: string;
  Lucro_Liquido: string;
  ROE: number | null;
  Margem_Liquida: number | null;
}

interface Indicador {
  nome: string;
  valor: number | null;
  unit: string;
}

const BRAPI_TOKEN = import.meta.env.VITE_BRAPI_TOKEN;
const BACKEND_URL = import.meta.env.VITE_BACKEND_URL;

export function calculateDividendYield(
  dividends: Dividend[],
  price: number
): number {
  const periodStart = new Date();
  periodStart.setMonth(periodStart.getMonth() - 12);

  const now = new Date();

  const totalDividends = dividends
    .filter((dividend) => {
      const paymentDate = new Date(dividend.paymentDate || "");
      return paymentDate >= periodStart && paymentDate <= now;
    })
    .reduce((sum, dividend) => sum + (dividend.rate || 0), 0);

  const dy = (totalDividends / price) * 100;

  return dy;
}

const EmpresaDetalhesPage: React.FC = () => {
  const { ticker } = useParams<{ ticker: string }>();
  const navigate = useNavigate();
  const { isDarkMode } = useTheme();
  const [empresa, setEmpresa] = useState<EmpresaData | null>(null);
  const [financialData, setFinancialData] = useState<FinancialData[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [errorDetails, setErrorDetails] = useState<string | null>(null);
  const [backendAvailable, setBackendAvailable] = useState(true);
  const [cnpj, setCnpj] = useState<string | null>(null);

  const fetchDadosFinanceiros = async (ticker: string) => {
    try {
      const cnpjRes = await axios.get(`${BACKEND_URL}/ticker/${ticker}/cnpj`);
      const rawCnpj = cnpjRes.data.cnpj;
      const cleanCnpj = rawCnpj.replace(/\D/g, "");
      setCnpj(cleanCnpj);
      const dadosRes = await axios.get(`${BACKEND_URL}/financials/${cleanCnpj}`);
      console.log("Dados financeiros obtidos:", dadosRes.data);
      return dadosRes.data;
    } catch (error) {
      console.error("Erro ao buscar dados do backend:", error);
      setErrorDetails("Dados financeiros indisponíveis no momento.");
      return null;
    }
  };

  const fetchDividends = async (ticker: string) => {
    try {
      const url = `https://brapi.dev/api/quote/${ticker}?modules=financialData,defaultKeyStatistics,incomeStatementHistory,balanceSheetHistory&dividends=true&token=${BRAPI_TOKEN}`;
      const response = await axios.get(url, { timeout: 10000 });
      console.log(`Resposta da API de dividendos para ${ticker}:`, response.data);
      return response.data.results?.[0]?.cashDividends || response.data.results?.[0]?.dividends || [];
    } catch (error: any) {
      console.error(`Erro ao buscar dividendos para ${ticker}:`, error.message);
      if (error.response?.status === 417) {
        setErrorDetails("Erro na API de dividendos: requisição inválida (417). Verifique o token ou parâmetros.");
      }
      return [];
    }
  };

  useEffect(() => {
    const checkBackend = async () => {
      try {
        await axios.get(`${BACKEND_URL}/health`, { timeout: 3000 });
        setBackendAvailable(true);
      } catch {
        setBackendAvailable(false);
      }
    };
    
    checkBackend();
  }, []);

  useEffect(() => {
    const fetchEmpresa = async () => {
      if (!ticker) {
        setEmpresa(null);
        setCarregando(false);
        setErrorDetails("Nenhum ticker fornecido na URL.");
        return;
      }

      setCarregando(true);
      setErrorDetails(null);

      try {
        const url = `https://brapi.dev/api/quote/${ticker}?modules=financialData,defaultKeyStatistics,incomeStatementHistory,balanceSheetHistory&fundamentals=true&dividends=true&token=${BRAPI_TOKEN}`;
        let response = await axios.get(url, { timeout: 10000 });

        if (response.status === 429) {
          console.warn(`Rate limit para ${ticker}. Aguardando...`);
          await new Promise(resolve => setTimeout(resolve, 1000));
          response = await axios.get(url, { timeout: 10000 });
        } else if (response.status === 417) {
          throw new Error("Requisição inválida (417). Verifique o token ou parâmetros da API.");
        }

        console.log("Resposta bruta da API brapi.dev:", response.data);
        console.log("Estrutura de dividendsData:", response.data.results?.[0]?.dividendsData);

        if (!response.data?.results?.[0]) {
          throw new Error("Nenhum resultado para o ticker.");
        }

        const result = response.data.results[0];
        const financial = result.financialData || {};
        const keyStats = result.defaultKeyStatistics || {};

        const price = result.regularMarketPrice ?? financial.currentPrice ?? result.price ?? null;
        console.log("Preço obtido:", {
          regularMarketPrice: result.regularMarketPrice,
          currentPrice: financial.currentPrice,
          price: result.price,
          finalPrice: price,
        });

        if (!price || price <= 0) {
          console.warn(`Preço inválido para ${ticker}: ${price}`);
        }

        const eps = keyStats.trailingEps;
        const pl = eps && eps !== 0 && price ? price / eps : null;

        const marketCap = result.marketCap;
        const totalRevenue = financial.totalRevenue;
        const ps = marketCap && totalRevenue ? marketCap / totalRevenue : null;

        const roeRaw = financial.returnOnEquity;
        const roe = roeRaw !== undefined && roeRaw !== null ? roeRaw * 100 : null;

        let dividends = result.cashDividends || result.dividends || result.dividendsData?.cashDividends || result.dividendsData?.dividends || [];
        console.log("Dividendos recebidos da API principal:", dividends);

        if (dividends.length === 0) {
          console.warn(`Nenhum dividendo encontrado na API principal para ${ticker}. Tentando endpoint de dividendos...`);
          dividends = await fetchDividends(ticker);
          console.log("Dividendos recebidos do endpoint de dividendos:", dividends);
        }

        const dy = calculateDividendYield(dividends, price || 1);

        const empresaData: EmpresaData = {
          nome: result.longName || result.shortName || result.symbol || "Nome não disponível",
          ticker: result.symbol || ticker,
          preco: price ?? 0,
          variacao: result.regularMarketChangePercent ?? 0,
          pl,
          roe,
          dy,
          ps,
          logoUrl: result.logoUrl || result.logourl || result.logo || undefined,
        };

        console.log("Empresa Data:", empresaData);
        setEmpresa(empresaData);

        if (backendAvailable) {
          const dados = await fetchDadosFinanceiros(ticker);
          if (dados) {
            setFinancialData(Array.isArray(dados) ? dados : dados.financials || []);
          }
        }
      } catch (error: any) {
        console.error("Erro ao carregar ticker:", error.message);
        setErrorDetails(`Erro ao carregar dados da empresa: ${error.message}`);
        setEmpresa(null);
      } finally {
        setCarregando(false);
      }
    };

    fetchEmpresa();
  }, [ticker, backendAvailable]);

  const getColorClass = (
    valor: number | null | undefined,
    isPercent = false
  ) => {
    if (valor == null) return "";
    if (isPercent) return valor > 0 ? "text-green-500" : "text-red-600";
    return valor > 0 && valor < 50 ? "text-green-500" : "text-red-600";
  };

  const formatValor = (valor: number | null | undefined, isPercent = false) => {
    if (valor == null || typeof valor !== "number") return "N/A";
    return isPercent
      ? `${valor.toFixed(2).replace(".", ",")}%`
      : valor.toFixed(2).replace(".", ",");
  };

  if (carregando) {
    return (
      <div className={`p-6 text-center min-h-screen ${isDarkMode ? "bg-[#01221B] text-white" : "bg-[#f5f5f5] text-black"}`}>
        <p>Carregando dados...</p>
        {!backendAvailable && (
          <p className="text-yellow-500 mt-2">Aviso: Dados financeiros podem estar incompletos (servidor offline)</p>
        )}
      </div>
    );
  }

  if (!empresa) {
    return (
      <div className={`p-6 text-center min-h-screen ${isDarkMode ? "bg-[#01221B]" : "bg-[#f5f5f5]"}`}>
        <p className="text-lg mb-4">
          {errorDetails?.includes("Nenhum resultado para o ticker")
            ? `O ticker ${ticker} não foi encontrado na base de dados.`
            : "Erro ao carregar dados da empresa."}
        </p>
        
        {errorDetails && (
          <div className={`mt-4 p-4 rounded-lg max-w-md mx-auto ${
            isDarkMode ? "bg-red-900 text-red-100" : "bg-red-100 text-red-800"
          }`}>
            <p className="font-semibold">Detalhes do erro:</p>
            <p className="text-sm">{errorDetails}</p>
          </div>
        )}
        
        <button 
          onClick={() => navigate(-1)}
          className={`mt-6 px-4 py-2 rounded ${
            isDarkMode ? "bg-[#00FF51] text-white" : "bg-green-500 text-white"
          }`}
        >
          Voltar para a lista
        </button>
      </div>
    );
  }

  const precoColor = empresa.variacao >= 0 ? "text-green-600" : "text-red-600";
  const Icon = empresa.variacao >= 0 ? ArrowUpRight : ArrowDownRight;

  const chartData = financialData.map(data => ({
    ano: data.Ano,
    lucro: parseFloat(data.Lucro_Liquido.replace("R$ ", "").replace(/\./g, "").replace(",", ".")) / 1000,
    roe: data.ROE
  }));

  return (
    <div className={`p-6 space-y-6 flex flex-col items-center min-h-screen ${isDarkMode ? "bg-[#01221B]" : "bg-[#f5f5f5]"}`}>
      <div className="w-full max-w-6xl">
        <button
          onClick={() => navigate(-1)}
          className={`px-4 py-2 rounded ${
            isDarkMode
              ? "bg-[#00FF51] hover:bg-[#10BC00] text-white"
              : "bg-green-500 hover:bg-green-600 text-white"
          }`}
        >
          Voltar
        </button>
      </div>

      <div className={`rounded-lg shadow-md p-6 w-full max-w-6xl flex flex-col space-y-6 ${
        isDarkMode
          ? "bg-[#27413c7f] border border-gray-300 text-white"
          : "bg-white border-gray-300 text-black"
       }`}>
        <div className="flex flex-col md:flex-row justify-between items-center mb-6">
          <div className="flex items-center space-x-6">
            {empresa.logoUrl ? (
            <img src={empresa.logoUrl} alt="Logo" className="w-20 h-20 rounded-lg object-contain" />
            ) : (
              <div className={`w-20 h-20 rounded flex items-center justify-center text-sm ${
                isDarkMode ? "text-white" : "bg-gray-200 text-gray-600"
              }`}>
                {empresa.ticker}
              </div>
            )}
            <div className="flex-1 overflow-hidden">
        <h2
          className={`text-base sm:text-lg font-semibold overflow-hidden text-ellipsis whitespace-nowrap max-w-[11ch] sm:max-w-none ${
            isDarkMode ? "text-white" : "text-black"
          }`}
          title={empresa.nome}
        >
          {empresa.nome}
        </h2>
        <p className={`text-sm mt-0.5 ${isDarkMode ? "text-gray-300" : "text-gray-500"}`}>
          {empresa.ticker}
        </p>
      </div>
          </div>
          <div className="flex items-center gap-1 text-xl font-semibold mt-8">
            <span className={precoColor}>
              R${formatValor(empresa.preco)}
            </span>
            <Icon size={24} className={precoColor} />
            <p className={`text-sm ${precoColor}`}>
              {formatValor(empresa.variacao, true)}{" "}
              <span className={isDarkMode ? "text-[#2c2c2c]" : "text-gray-500"}>hoje</span>
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-3">
          {([
            { nome: "P/L", valor: empresa.pl, unit: "" },
            { nome: "ROE", valor: empresa.roe, unit: "%" },
            { nome: "DY", valor: empresa.dy, unit: "%" },
            { nome: "P/S", valor: empresa.ps, unit: "" },
          ] as Indicador[]).map(({ nome, valor, unit }) => (
            <div key={nome} className="flex flex-col items-center">
              <p className={`uppercase text-sm font-bold ${
                isDarkMode ? "text-[#fff]" : "text-gray-600"
              } mb-1`}>
                {nome}
              </p>
              <div className={`border rounded-lg shadow-lg p-4 w-full text-center ${
                isDarkMode
                  ? "border border-gray-300 bg-[none] text-white"
                  : "border-gray-300 bg-white text-black"
              }`}>
                <p className={`text-lg font-bold ${getColorClass(valor, unit === "%")}`}>
                  {formatValor(valor, unit === "%")}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
      
      <Rentabilidade empresa={empresa} isDarkMode={isDarkMode} />
      {cnpj && (
      <Tabela_Resultados cnpj={cnpj} />
      )}

      {empresa && cnpj && (
      <Tabela_Metricas ticker={empresa.ticker} cnpj={cnpj} />
      )}
      {empresa && cnpj && (
      <Tabela_Endividamento cnpj={cnpj} />
      )}
      
      {empresa && cnpj && (
      <Tabela_FluxoCaixa cnpj={cnpj} />
      )}
      {empresa && cnpj && (
      <Tabela_BalancoPatrimonial cnpj={cnpj} />
      )}


      {financialData.length > 0 ? (
        <div className={`rounded-lg shadow-md p-6 w-full max-w-6xl ${
          isDarkMode
            ? "bg-[#27413c7f] border border-gray-300 text-white"
            : "bg-white border-gray-300 text-black"
        }`}>
          <h3 className={`text-lg font-semibold mb-6 ${
            isDarkMode ? "text-[#fff]" : "text-black"
          }`}>
            Resultados Financeiros
          </h3>
          
          <div className="flex flex-col md:flex-row gap-8">
            <div className="w-full md:w-1/2 overflow-x-auto">
              <table className="w-full text-center">
                <thead>
                  <tr className={`${isDarkMode ? "bg-[none]" : "bg-gray-100"}`}>
                    <th className={`p-4 border-b ${isDarkMode ? "border-gray-500 text-white" : "border-gray-300 text-black"}`}>
                      Ano
                    </th>
                    <th className={`p-4 border-b ${isDarkMode ? "border-gray-500 text-white" : "border-gray-300 text-black"}`}>
                      Receita Líquida
                    </th>
                    <th className={`p-4 border-b ${isDarkMode ? "border-gray-500 text-white" : "border-gray-300 text-black"}`}>
                      Lucro Líquido
                    </th>
                    <th className={`p-4 border-b ${isDarkMode ? "border-gray-500 text-white" : "border-gray-300 text-black"}`}>
                      MLL
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {financialData.map((data, index) => (
                    <tr key={index} className={`min-h-12 ${
                      index % 2 === 0
                        ? isDarkMode
                          ? "bg-[none]"
                          : "bg-white"
                        : isDarkMode
                        ? "bg-[none]"
                        : "bg-gray-50"
                    }`}>
                      <td className={`p-4 border ${
                        isDarkMode ? "border-[#525252] text-[#fff]" : "border-gray-300 text-black"
                      } font-semibold text-sm`}>
                        {data.Ano}
                      </td>
                      <td className={`p-4 border ${
                        isDarkMode ? "border-[#525252] text-[#fff]" : "border-gray-300 text-black"
                      } text-sm`}>
                        {data.Receita_Liquida}
                      </td>
                      <td className={`p-4 border ${
                        isDarkMode ? "border-[#525252] text-[#fff]" : "border-gray-300 text-black"
                      } text-sm`}>
                        {data.Lucro_Liquido}
                      </td>
                      <td className={`p-4 border ${
                        isDarkMode ? "border-[#525252] text-[#fff]" : "border-gray-300 text-black"
                      } text-sm`}>
                        {data.Margem_Liquida === null ? "N/D" : `${data.Margem_Liquida.toFixed(2)}%`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="w-full md:w-1/2">
              <ResponsiveContainer width="100%" height={350}>
                <ComposedChart
                  data={chartData}
                  margin={{ top: 20, right: 20, bottom: 20, left: 20 }}
                  className="mx-auto"
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={isDarkMode ? "#fff" : "#E2E8F0"} />
                  <XAxis dataKey="ano" stroke={isDarkMode ? "#fff" : "#4A5568"} />
                  <YAxis yAxisId="left" orientation="left" stroke={isDarkMode ? "#fff" : "#4A5568"} />
                  <YAxis yAxisId="right" orientation="right" stroke={isDarkMode ? "#fff" : "#38A169"} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: isDarkMode ? "#2D3748" : "#FFFFFF",
                      borderColor: isDarkMode ? "#4A5568" : "#E2E8F0",
                      color: isDarkMode ? "#FFFFFF" : "#2D3748",
                    }}
                  />
                  <Legend wrapperStyle={{ color: isDarkMode ? "#1b1a1a" : "#4A5568" }} />
                  <Bar yAxisId="left" dataKey="lucro" name="Lucro Líquido (mil)" fill={isDarkMode ? "#4FD1C5" : "#38B2AC"} />
                  <Line yAxisId="right" type="monotone" dataKey="roe" name="ROE (%)" stroke={isDarkMode ? "#F6E05E" : "#D69E2E"} strokeWidth={2} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      ) : (
        <div className={`rounded-lg shadow-md p-6 w-full max-w-6xl ${
          isDarkMode
            ? "border-[#EDFDFD] bg-gradient-to-tl from-[#26a48b7f] to-[#27413cbd] text-white"
            : "border-gray-400 bg-white text-black"
        }`}>
          <h3 className={`text-lg font-semibold mb-4 ${
            isDarkMode ? "text-[#D6EFCD]" : "text-black"
          }`}>
            Dados Financeiros
          </h3>
          <p className={isDarkMode ? "text-[#D6EFCD]" : "text-gray-600"}>
            {backendAvailable 
              ? "Dados financeiros não disponíveis para esta empresa."
              : "Servidor de dados financeiros temporariamente indisponível."}
          </p>
        </div>  
      )}
      <Resumo_Exec />
    </div>
  );
};

export default EmpresaDetalhesPage;