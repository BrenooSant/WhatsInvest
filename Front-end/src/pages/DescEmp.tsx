import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { ArrowUpRight, ArrowDownRight, Pencil } from "lucide-react";
import { ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from "recharts";
import { useTheme } from "../ThemeContext";

interface EmpresaData {
  nome: string;
  ticker: string;
  preco: number;
  variacao: number;
  roe: number;
  dy: number;
  pl: number;
  ps: number;
  logoUrl?: string;
}

interface FinancialData {
  Ano: string;
  Receita_Liquida: string;
  Lucro_Liquido: string;
  ROE: number;
}

const BRAPI_TOKEN = "nRWJbH5Bp5SGETJjtpSrNi";
const BACKEND_URL = "http://127.0.0.1:8000";

const calculateDividendYield = (dividends: any[], price: number): number => {
  if (!dividends || !Array.isArray(dividends) || price === 0) return 0;
  const totalDividends = dividends.reduce((sum, dividend) => sum + (dividend.amount || 0), 0);
  return (totalDividends / price) * 100 || 0;
};

const EmpresaDetalhesPage: React.FC = () => {
  const { ticker } = useParams<{ ticker: string }>();
  const navigate = useNavigate();
  const { isDarkMode } = useTheme();
  const [empresa, setEmpresa] = useState<EmpresaData | null>(null);
  const [financialData, setFinancialData] = useState<FinancialData[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [errorDetails, setErrorDetails] = useState<string | null>(null);
  const [backendAvailable, setBackendAvailable] = useState(true);

  const fetchDadosFinanceiros = async (ticker: string) => {
    try {
      const cnpjRes = await axios.get(`${BACKEND_URL}/ticker/${ticker}/cnpj`);
      const rawCnpj = cnpjRes.data.cnpj;
      const cnpj = rawCnpj.replace(/\D/g, "");
      const dadosRes = await axios.get(`${BACKEND_URL}/financials/${cnpj}`);
      console.log("Dados obtidos:", dadosRes.data);
      return dadosRes.data;
    } catch (error) {
      console.error("Erro ao buscar dados do backend:", error);
      setErrorDetails("Dados financeiros indisponíveis no momento.");
      return null;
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
        setErrorDetails("Nenhum ticker fornecido na URL");
        return;
      }
      
      setCarregando(true);
      setErrorDetails(null);
      
      try {
        const url = `https://brapi.dev/api/quote/${ticker}?modules=financialData,defaultKeyStatistics,incomeStatementHistory,balanceSheetHistory&fundamentals=true&token=${BRAPI_TOKEN}`;
        const response = await axios.get(url, { timeout: 15000 });
        
        console.log("Resposta bruta da API brapi.dev:", response.data);
        
        if (!response.data?.results?.[0]) {
          throw new Error("Ticker não encontrado na API");
        }
        
        const result = response.data.results[0];
        const financial = result.financialData || {};
        const price = financial.currentPrice ?? result.regularMarketPrice ?? 0;
        
        const empresaData: EmpresaData = {
          nome: result.longName || result.shortName || result.symbol || "Nome não disponível",
          ticker: result.symbol || ticker,
          preco: price,
          variacao: result.regularMarketChangePercent ?? 0,
          pl: financial.priceToEarnings !== undefined ? financial.priceToEarnings : 0,
          roe: financial.returnOnEquity !== undefined ? financial.returnOnEquity * 100 : 0,
          dy: calculateDividendYield(result.dividendsData?.cashDividends || [], price),
          ps: financial.priceToSales !== undefined ? financial.priceToSales : 0,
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
        
      } catch (error) {
        console.error("Erro ao buscar dados da empresa:", error);
        if (axios.isAxiosError(error)) {
          if (error.response?.status === 400) {
            setErrorDetails("Requisição inválida à API. Verifique o ticker ou o formato da solicitação.");
          } else {
            setErrorDetails(`Erro na API: ${error.response?.status || 'Desconhecido'} - ${error.message}`);
          }
        } else {
          setErrorDetails(String(error));
        }
        setEmpresa(null);
      } finally {
        setCarregando(false);
      }
    };

    fetchEmpresa();
  }, [ticker, backendAvailable]);

  const getColorClass = (valor: number | null | undefined, isPercent = false) => {
    if (valor == null) return "";
    if (isPercent) return valor > 0 ? "text-green-500" : "text-red-600";
    return valor > 0 && valor < 50 ? "text-green-500" : "text-red-600";
  };

  const formatValor = (valor: number | null | undefined, isPercent = false) => {
    if (valor == null || typeof valor !== 'number') return "N/A";
    return isPercent ? `${valor.toFixed(2).replace(".", ",")}%` : valor.toFixed(2).replace(".", ",");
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
          {errorDetails?.includes("Ticker não encontrado") 
            ? `O ticker ${ticker} não foi encontrado na base de dados.`
            : errorDetails?.includes("API") || errorDetails?.includes("Requisição inválida")
            ? "Erro ao conectar com a API de dados financeiros."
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
    roe: data.ROE / 1e7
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
          ? "border-[#EDFDFD] bg-gradient-to-tl from-[#26a48b7f] to-[#27413cbd] text-white"
          : "border-gray-400 bg-white text-black"
      }`}>
        <div className="flex flex-col md:flex-row justify-between items-center mb-6">
          <div className="flex items-center space-x-6">
            {empresa.logoUrl ? (
              <img
                src={empresa.logoUrl}
                alt={`${empresa.nome} Logo`}
                className="w-20 h-20 rounded-lg object-contain"
                onError={() => setEmpresa({...empresa, logoUrl: undefined})}
              />
            ) : (
              <div className={`w-20 h-20 rounded flex items-center justify-center text-sm ${
                isDarkMode ? "bg-[#2a2a2a] text-white" : "bg-gray-200 text-gray-600"
              }`}>
                {empresa.ticker}
              </div>
            )}
            <div className="max-w-[70%]">
              <h2 className={`text-xl font-semibold leading-tight truncate ${
                isDarkMode ? "text-[#D6EFCD]" : "text-black"
              }`}>
                {empresa.nome}
              </h2>
              <p className={`text-sm mt-0.5 ${isDarkMode ? "text-[#D6EFCD]" : "text-gray-500"}`}>
                {empresa.ticker}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1 text-xl font-semibold">
            <span className={precoColor}>
              R${formatValor(empresa.preco)}
            </span>
            <Icon size={24} className={precoColor} />
            <p className={`text-sm ${precoColor}`}>
              {formatValor(empresa.variacao, true)}{" "}
              <span className={isDarkMode ? "text-[#D6EFCD]" : "text-gray-500"}>hoje</span>
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-4">
          {[
            { nome: "P/L", valor: empresa.pl, unit: "" },
            { nome: "ROE", valor: empresa.roe, unit: "%" },
            { nome: "DY", valor: empresa.dy, unit: "%" },
            { nome: "P/VP", valor: empresa.ps, unit: "" },
          ].map(({ nome, valor, unit }) => (
            <div key={nome} className="flex flex-col items-center">
              <p className={`uppercase text-sm font-bold ${
                isDarkMode ? "text-[#D6EFCD]" : "text-gray-600"
              } mb-1`}>
                {nome}
              </p>
              <div className={`border rounded-lg shadow-sm p-4 w-full text-center ${
                isDarkMode
                  ? "border-[#EDFDFD] bg-[#27413c7f] text-white"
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
      
      <div className={`rounded-lg shadow-md p-10 w-full max-w-6xl ${
        isDarkMode ? "bg-[#e7e4e4] text-[#323131]" : "bg-white text-black"
      }`}>
        <h3 className={`text-lg font-semibold mb-8 ${isDarkMode ? "text-[#0a0a0a]" : "text-black"}`}>Rentabilidade {empresa.nome}</h3>
        <div className={`flex justify-between text-sm border-b ${
          isDarkMode ? "text-[#323131] border-[#1d2020]" : "text-gray-700 border-gray-500"
        }`}>
          {["1 ano ","|", "9 meses","|", "6 meses","|", "3 meses","|", "1 mês","|", "Hoje"].map((periodo) => (
            <span key={periodo}>{periodo}</span>))}
          </div>
      </div>

      {financialData.length > 0 ? (
        <div className={`rounded-lg shadow-md p-6 w-full max-w-6xl ${
          isDarkMode
            ? "border-[#EDFDFD] bg-gradient-to-tl from-[#26a48b7f] to-[#27413cbd] text-white"
            : "border-gray-400 bg-white text-black"
        }`}>
          <h3 className={`text-lg font-semibold mb-6 ${
            isDarkMode ? "text-[#D6EFCD]" : "text-black"
          }`}>
            Resultados Financeiros
          </h3>
          
          <div className="flex flex-col md:flex-row gap-6">
            <div className="w-full md:w-1/2 overflow-x-auto">
              <table className="w-full border-collapse text-center">
                <thead>
                  <tr className={`min-h-16 ${
                    isDarkMode ? "bg-[#2a2a2a]" : "bg-gray-100"
                  }`}>
                    <th className={`p-4 border-b ${
                      isDarkMode ? "border-[#EDFDFD] text-white" : "border-gray-300 text-black"
                    } text-sm font-semibold`}>
                      Ano
                    </th>
                    <th className={`{p-4 border-b ${
                      isDarkMode ? "border-[#EDFDFD] text-white" : "border-gray-300 text-black"
                    } text-sm font-semibold`}>
                      Receita Líquida
                    </th>
                    <th className={`p-4 border-b ${
                      isDarkMode ? "border-[#EDFDFD] text-white" : "border-gray-300 text-black"
                    } text-sm font-semibold`}>
                      Lucro Líquido
                    </th>
                    <th className={`p-4 border-b ${
                      isDarkMode ? "border-[#EDFDFD] text-white" : "border-gray-300 text-black"
                    } text-sm font-semibold`}>
                      ROE
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {financialData.map((data, index) => (
                    <tr key={index} className={`min-h-12 ${
                      index % 2 === 0
                        ? isDarkMode
                          ? "bg-[#2a2a2a]"
                          : "bg-white"
                        : isDarkMode
                        ? "bg-[#333333]"
                        : "bg-gray-50"
                    }`}>
                      <td className={`p-4 border ${
                        isDarkMode ? "border-[#EDFDFD] text-white" : "border-gray-300 text-black"
                      } font-semibold text-sm`}>
                        {data.Ano}
                      </td>
                      <td className={`p-4 border ${
                        isDarkMode ? "border-[#EDFDFD] text-white" : "border-gray-300 text-black"
                      } text-sm`}>
                        {data.Receita_Liquida}
                      </td>
                      <td className={`p-4 border ${
                        isDarkMode ? "border-[#EDFDFD] text-white" : "border-gray-300 text-black"
                      } text-sm`}>
                        {data.Lucro_Liquido}
                      </td>
                      <td className={`p-4 border ${
                        isDarkMode ? "border-[#EDFDFD] text-white" : "border-gray-300 text-black"
                      } text-sm`}>
                        {(data.ROE / 1e7).toFixed(2)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="w-full md:w-1/2">
              <ComposedChart
                width={500}
                height={350}
                data={chartData}
                margin={{ top: 20, right: 20, bottom: 20, left: 20 }}
                className="mx-auto"
              >
                <CartesianGrid strokeDasharray="3 3" stroke={isDarkMode ? "#4A5568" : "#E2E8F0"} />
                <XAxis 
                  dataKey="ano" 
                  stroke={isDarkMode ? "#D6EFCD" : "#4A5568"} 
                />
                <YAxis 
                  yAxisId="left" 
                  orientation="left" 
                  stroke={isDarkMode ? "#D6EFCD" : "#4A5568"} 
                />
                <YAxis 
                  yAxisId="right" 
                  orientation="right" 
                  stroke={isDarkMode ? "#48BB78" : "#38A169"} 
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: isDarkMode ? "#2D3748" : "#FFFFFF",
                    borderColor: isDarkMode ? "#4A5568" : "#E2E8F0",
                    color: isDarkMode ? "#FFFFFF" : "#2D3748",
                  }}
                />
                <Legend 
                  wrapperStyle={{
                    color: isDarkMode ? "#D6EFCD" : "#4A5568",
                  }}
                />
                <Bar 
                  yAxisId="left"
                  dataKey="lucro" 
                  name="Lucro Líquido (mil)" 
                  fill={isDarkMode ? "#4FD1C5" : "#38B2AC"} 
                />
                <Line 
                  yAxisId="right"
                  type="monotone" 
                  dataKey="roe" 
                  name="ROE (%)" 
                  stroke={isDarkMode ? "#F6E05E" : "#D69E2E"} 
                  strokeWidth={2}
                />
              </ComposedChart>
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
      <h3 className={`text-lg font-semibold mb-6 ${
            isDarkMode ? "text-[#D6EFCD]" : "text-black"
          }`}>
            Resultados Financeiros
          </h3>
        <div className="grid grid-cols-5 grid-rows-6 gap-4 rounded-lg shadow-md p-6 w-full max-w-6xl bg-[#ffffff]">

            <div className="col-span-3 row-span-4 bg-[#f5f5f5] h-80 rounded-lg">
              <h3 className="text-lg font-medium p-4 ">Conclusão</h3>
            </div>

            <div className="col-span-2 row-span-2 col-start-4 bg-[#f5f5f5] h-40 rounded-lg">
              <h3 className="text-lg font-medium p-4">Pontos Positivos</h3>
              </div>

            <div className="col-span-2 row-span-2 col-start-4 row-start-3 bg-[#f5f5f5] h-40 rounded-lg">
            <h3 className="text-lg font-medium p-4">Pontos Negativos</h3>
            </div>

            <div className="col-span-2 row-span-2 col-start-4 row-start-5 bg-[#f5f5f5] h-40 rounded-lg">
            <h3 className="text-lg font-medium p-4">Pontos de atenção</h3>
            </div>

            <div className="col-span-3 row-span-2 col-start-1 row-start-5 bg-[#f5f5f5] rounded-lg">
            <h3 className="text-lg font-medium p-4">Previsão para 2026</h3>
            <button className="flex  text-gray-500 hover:text-black">
            <Pencil size={18} />
            </button>
            </div>

        </div>
    </div>
  );
};

export default EmpresaDetalhesPage;