import axios from "axios";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronDown, ChevronUp } from "lucide-react";
import { useTheme } from "../../ThemeContext";
import "./carousel.css";

interface EmpresaData {
  nome: string;
  ticker: string;
  preco: number;
  pl: number;
  roe: number;
  dy: number;
  ps: number;
  variacao?: number;
}

const BRAPI_TOKEN = import.meta.env.VITE_BRAPI_TOKEN;

function calculateDividendYield(dividends: any[], price: number): number {
  if (!dividends || !Array.isArray(dividends) || price <= 0) return 0;
  const oneYearAgo = new Date();
  oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);

  let totalDividends = 0;
  for (const dividend of dividends) {
    if (dividend.paymentDate && dividend.rate) {
      try {
        const paymentDate = new Date(dividend.paymentDate);
        if (oneYearAgo <= paymentDate && paymentDate <= new Date()) {
          totalDividends += dividend.rate;
        }
      } catch {
        continue;
      }
    }
  }
  return totalDividends > 0 ? (totalDividends / price) * 100 : 0;
}

const Cardhome: React.FC = () => {
  const [empresas, setEmpresas] = useState<EmpresaData[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
  const { isDarkMode } = useTheme();

  useEffect(() => {
    async function fetchCompanyData(ticker: string): Promise<EmpresaData | null> {
      try {
        const url = `https://brapi.dev/api/quote/${ticker}?modules=financialData,defaultKeyStatistics,incomeStatementHistory,balanceSheetHistory&fundamentals=true&token=${BRAPI_TOKEN}`;
        const response = await axios.get(url, { timeout: 10000 });
        
        if (!response.data.results || !response.data.results[0]) {
          console.warn(`[AVISO] Nenhum dado retornado para o ticker ${ticker}`);
          return null;
        }

        const result = response.data.results[0];
        console.log(`[DEBUG] Dados completos de ${ticker}:`, {
  ticker: result.symbol,
  currentPrice: result.financialData?.currentPrice,
  regularMarketPrice: result.regularMarketPrice,
  ask: result.ask,
  bid: result.bid,
  fiftyTwoWeekLow: result.fiftyTwoWeekLow,
  fullResult: result,
});


        const financial = result.financialData || {};
        const price = result.regularMarketPrice ?? result.financial.currentPrice ?? null;

        if (!price || price <= 0) {
          console.warn(`[AVISO] Preço inválido para ${ticker}:`, { currentPrice: financial.currentPrice, regularMarketPrice: result.regularMarketPrice });
          return null;
        }

        const marketCap = result.marketCap;
        const totalRevenue = financial.totalRevenue;
        const ps = marketCap && totalRevenue ? marketCap / totalRevenue : 0;

        const roeRaw = financial.returnOnEquity;
        const roe = roeRaw !== undefined && roeRaw !== null ? roeRaw * 100 : 0;

        const keyStats = result.defaultKeyStatistics || {};
        const eps = keyStats.trailingEps;
        const pl = eps && eps !== 0 ? price / eps : 0;

        const dividends = result.dividendsData?.cashDividends || [];
        const dy = calculateDividendYield(dividends, price);

        return {
          nome: result.longName || result.shortName || result.symbol || "Nome não disponível",
          ticker: result.symbol || ticker,
          preco: price,
          pl,
          roe,
          dy,
          ps,
          variacao: result.regularMarketChangePercent ?? 0,
        };
      } catch (error) {
        console.error(`[ERRO] ${ticker}:`, error);
        return null;
      }
    }

    async function fetchRecentCompanies() {
      setCarregando(true);
      setError(null);
      try {
        const url = `https://brapi.dev/api/quote/list?limit=8&token=${BRAPI_TOKEN}`;
        const response = await axios.get(url, { timeout: 10000 });
        if (!response.data.stocks || response.data.stocks.length === 0) {
          throw new Error("Nenhuma empresa encontrada na lista de cotações.");
        }

        const tickers = response.data.stocks.map((stock: any) => stock.stock);
        const companyPromises = tickers.map((ticker: string) => fetchCompanyData(ticker));
        const companies = await Promise.all(companyPromises);
        const validCompanies = companies.filter((company): company is EmpresaData => company !== null);

        if (validCompanies.length === 0) {
          throw new Error("Nenhuma empresa válida retornada da API.");
        }

        setEmpresas(validCompanies);
      } catch (error) {
        console.error("Erro ao buscar empresas recentes:", error);
        setError("Erro ao carregar empresas. Tente novamente mais tarde.");
      } finally {
        setCarregando(false);
      }
    }

    fetchRecentCompanies();
  }, []);

  const getColorClass = (valor: number | null, isPercent = false) => {
    if (valor === null || valor === undefined) return "";
    if (isPercent) return valor > 0 ? "text-green-500" : "text-red-600";
    return valor > 0 && valor < 50 ? "text-green-500" : "text-red-600";
  };

  const formatValor = (valor: number | null, isPercent = false) => {
    if (valor === null || valor === undefined) return "N/A";
    return isPercent ? `${valor.toFixed(2).replace(".", ",")}%` : valor.toFixed(2).replace(".", ",");
  };

  if (carregando) {
    return (
      <section
        className={`w-full py-6 sm:py-8 ${isDarkMode ? "bg-[#01221B] text-white" : "bg-[#f5f5f5] text-gray-800"}`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 text-center">
          <p>Carregando dados...</p>
        </div>
      </section>
    );
  }

  if (error || empresas.length === 0) {
    return (
      <section
        className={`w-full py-6 sm:py-8 ${isDarkMode ? "bg-[#01221B] text-white" : "bg-[#f5f5f5] text-gray-800"}`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 text-center">
          <p className="text-lg text-red-600">{error || "Nenhuma empresa encontrada."}</p>
        </div>
      </section>
    );
  }

  return (
    <section
      className={`w-full py-6 sm:py-8 ${isDarkMode ? "bg-[#01221B] text-white" : "bg-[#f5f5f5] text-gray-800"}`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <h2
          className={`text-xl sm:text-2xl font-semibold mb-6 sm:mb-8 text-center sm:text-left ${
            isDarkMode ? "text-[#FFFFFF]" : "text-gray-800"
          }`}
        >
          Empresas recentes
        </h2>

        <div className="overflow-hidden group max-w-[1200px] mx-auto">
          <div className="flex gap-4 sm:gap-6 animate-carousel group-hover:paused">
            {empresas.map((empresa, i) => {
              const precoColor = empresa.variacao && empresa.variacao >= 0 ? "text-green-600" : "text-red-600";
              const chevronIcon =
                empresa.variacao && empresa.variacao >= 0 ? (
                  <ChevronUp size={16} className={precoColor} />
                ) : (
                  <ChevronDown size={16} className={precoColor} />
                );

              return (
                <div
                  key={i}
                  className={`flex-none w-[220px] sm:w-[250px] h-[280px] sm:h-[300px] flex flex-col justify-between rounded-lg p-4 sm:p-6 text-center border-l-4 ${
                    isDarkMode
                      ? "bg-[#27413c7f] border-[#00FF51] text-white"
                      : "bg-white border-gray-300 text-black"
                  }`}
                >
                  <div className="flex-grow">
                    <div className="max-w-[80%] mx-auto">
                      <h3
                        className={`text-base sm:text-lg font-semibold leading-snug truncate ${
                          isDarkMode ? "text-[#EBEBEB]" : "text-gray-800"
                        }`}
                        title={empresa.nome}
                      >
                        {empresa.nome}
                      </h3>
                      <p
                        className={`text-xs sm:text-sm mb-3 sm:mb-4 ${isDarkMode ? "text-[#999494]" : "text-gray-600"}`}
                      >
                        {empresa.ticker}
                      </p>
                    </div>

                    <div className="flex items-center justify-center gap-1 mb-3 sm:mb-4">
                      <span className={`text-base sm:text-lg font-semibold ${precoColor}`}>
                        R${formatValor(empresa.preco)}
                      </span>
                      {chevronIcon}
                    </div>

                    <div className="grid grid-cols-2 gap-3 sm:gap-4 text-xs sm:text-sm">
                      <div>
                        <p
                          className={`font-bold ${isDarkMode ? "text-[#D6EFCD]" : "text-gray-600"}`}
                        >
                          P/L
                        </p>
                        <p className={getColorClass(empresa.pl)}>{formatValor(empresa.pl)}</p>
                      </div>
                      <div>
                        <p
                          className={`font-bold ${isDarkMode ? "text-[#D6EFCD]" : "text-gray-600"}`}
                        >
                          ROE
                        </p>
                        <p className={getColorClass(empresa.roe, true)}>
                          {formatValor(empresa.roe, true)}
                        </p>
                      </div>
                      <div>
                        <p
                          className={`font-bold ${isDarkMode ? "text-[#D6EFCD]" : "text-gray-600"}`}
                        >
                          DY
                        </p>
                        <p className={getColorClass(empresa.dy, true)}>
                          {formatValor(empresa.dy, true)}
                        </p>
                      </div>
                      <div>
                        <p
                          className={`font-bold ${isDarkMode ? "text-[#D6EFCD]" : "text-gray-600"}`}
                        >
                          P/VP
                        </p>
                        <p className={getColorClass(empresa.ps)}>{formatValor(empresa.ps)}</p>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => navigate(`/empresa/${empresa.ticker}`)}
                    className={`mt-3 sm:mt-4 text-xs sm:text-sm px-3 py-1 rounded-md hover:transition-colors ${
                      isDarkMode
                        ? "bg-[#6ad152] text-white hover:bg-[#529437]"
                        : "bg-green-500 text-white hover:bg-green-600"
                    }`}
                  >
                    Ver detalhes
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};

export default Cardhome;