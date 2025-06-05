import axios from "axios";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronDown, ChevronUp } from "lucide-react";
import { useTheme } from "../../ThemeContext";
import "./carousel.css";

interface Dividend {
  paymentDate?: string | null;
  lastDatePrior?: string;
  rate: number;
}

interface EmpresaData {
  nome: string;
  ticker: string;
  preco: number | null;
  pl: number | null;
  roe: number | null;
  dy: number | null;
  ps: number | null;
  variacao: number | null;
}

const BRAPI_TOKEN = import.meta.env.VITE_BRAPI_TOKEN;

// Lista fixa de tickers fornecidos
const TICKERS = ["BMKS3", "AMBP3", "SBSP3", "BAZA3", "EMBR3", "UNIP3", "VALE3", "ORVR3"];

function calculateDividendYield(dividends: Dividend[], price: number | null) {
  if (!Array.isArray(dividends) || !price) return 0;

  const oneYearAgo = new Date();
  oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1); // Último ano
  const currentDate = new Date();

  let totalDividends = 0;
  for (const d of dividends) {
    const date = d.paymentDate || d.lastDatePrior;
    const paymentDate = date ? new Date(date) : null;
    if (
      typeof d.rate === "number" &&
      paymentDate &&
      !isNaN(paymentDate.getTime()) &&
      paymentDate >= oneYearAgo &&
      paymentDate <= currentDate
    ) {
      totalDividends += d.rate;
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
      if (!BRAPI_TOKEN) {
        console.error("Token da Brapi não configurado.");
        return null;
      }
      try {
        const url = `https://brapi.dev/api/quote/${ticker}?modules=financialData,defaultKeyStatistics,incomeStatementHistory,balanceSheetHistory&dividends=true&token=${BRAPI_TOKEN}`;
        const response = await axios.get(url, { timeout: 10000 });

        const result = response.data.results?.[0];
        if (!result) return null;

        const financial = result.financialData || {};
        const marketCap = result.marketCap;
        const totalRevenue = financial.totalRevenue;
        const ps = marketCap && totalRevenue ? marketCap / totalRevenue : null;
        const roeRaw = financial.returnOnEquity;
        const roe = roeRaw != null ? roeRaw * 100 : null;
        const keyStats = result.defaultKeyStatistics || {};
        const eps = keyStats.trailingEps;
        const price = result.regularMarketPrice ?? financial.currentPrice ?? null;
        const pl = eps && eps !== 0 && price ? price / eps : null;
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
          variacao: result.regularMarketChangePercent ?? null,
        };
      } catch (err) {
        console.error(`Erro ao buscar dados para ${ticker}:`, err);
        return null;
      }
    }

    async function fetchRecentCompanies() {
      setCarregando(true);
      setError(null);
      try {
        const companyPromises = TICKERS.map((ticker) => fetchCompanyData(ticker));
        const companies = await Promise.all(companyPromises);
        const validCompanies = companies.filter((c): c is EmpresaData => c !== null);

        if (validCompanies.length < TICKERS.length) {
          console.warn(`Apenas ${validCompanies.length} empresas carregadas de ${TICKERS.length} solicitadas.`);
        }

        setEmpresas(validCompanies);
      } catch (err) {
        console.error("Erro ao buscar empresas:", err);
        setError("Erro ao carregar empresas. Tente novamente.");
      } finally {
        setCarregando(false);
      }
    }

    fetchRecentCompanies();
  }, []);

  const getColorClass = (
    valor: number | null,
    metric: "pl" | "roe" | "dy" | "ps" | "variacao"
  ) => {
    if (valor === null) return "";
    if (metric === "variacao" || metric === "roe" || metric === "dy") {
      return valor > 0 ? "text-green-500" : "text-red-600";
    }
    if (metric === "pl") return valor > 0 && valor < 30 ? "text-green-500" : "text-red-600";
    if (metric === "ps") return valor > 0 && valor < 10 ? "text-green-500" : "text-red-600";
    return "";
  };

  const formatValor = (valor: number | null, isPercent = false) => {
    if (valor === null) return "N/A";
    return isPercent
      ? `${valor.toFixed(2).replace(".", ",")}%`
      : `R$${valor.toFixed(2).replace(".", ",")}`;
  };

  if (carregando) {
    return (
      <section className={`w-full py-6 sm:py-8 ${isDarkMode ? "bg-[#01221B] text-white" : "bg-[#f5f5f5] text-gray-800"}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 text-center">
          <p>Carregando dados...</p>
          <progress className="w-96 h-3 mt-2" max={8} value={empresas.length}></progress>
        </div>
      </section>
    );
  }

  if (error || empresas.length === 0) {
    return (
      <section className={`w-full py-6 sm:py-8 ${isDarkMode ? "bg-[#01221B] text-white" : "bg-[#f5f5f5] text-gray-800"}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 text-center">
          <p className="text-lg text-red-600">{error || "Nenhuma empresa encontrada."}</p>
          <button
            onClick={() => window.location.reload()}
            className={`mt-4 px-4 py-2 rounded ${isDarkMode ? "bg-[#00FF51] text-white" : "bg-green-500 text-white"}`}
          >
            Tentar Novamente
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className={`w-full py-6 sm:py-8 ${isDarkMode ? "bg-[#01221B] text-white" : "bg-[#f5f5f5] text-gray-800"}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <h2 className={`text-xl sm:text-2xl font-semibold mb-6 sm:mb-8 text-center sm:text-left ${isDarkMode ? "text-[#FFFFFF]" : "text-gray-800"}`}>
          Maiores cotações
        </h2>
        <div className="overflow-hidden group max-w-[1200px] mx-auto">
          <div className="flex gap-4 sm:gap-6 animate-carousel group-hover:paused">
            {empresas.map((empresa, i) => {
              const precoColor = empresa.variacao && empresa.variacao >= 0 ? "text-green-600" : "text-red-600";
              const chevronIcon = empresa.variacao && empresa.variacao >= 0 ? (
                <ChevronUp size={16} className={precoColor} />
              ) : (
                <ChevronDown size={16} className={precoColor} />
              );

              return (
                <div
                  key={i}
                  className={`flex-none w-[220px] sm:w-[250px] h-[280px] sm:h-[300px] flex flex-col justify-between rounded-lg p-4 sm:p-6 text-center border border-gray-400 ${
                    isDarkMode ? "bg-[#27413c7f] border-[#00FF51] text-white" : "bg-white border-gray-300 text-black"
                  }`}
                  onClick={() => navigate(`/empresa/${empresa.ticker}`)}
                  role="button"
                  tabIndex={0}
                >
                  <div className="flex-grow">
                    <div className="max-w-[80%] mx-auto">
                      <h3 className="text-base sm:text-lg font-semibold leading-snug truncate" title={empresa.nome}>
                        {empresa.nome}
                      </h3>
                      <p className="text-xs sm:text-sm mb-3 sm:mb-4 text-gray-600">{empresa.ticker}</p>
                    </div>
                    <div className="flex items-center justify-center gap-1 mb-3 sm:mb-4">
                      <span className={`text-base sm:text-lg font-semibold ${precoColor}`}>
                        {formatValor(empresa.preco)}
                      </span>
                      {chevronIcon}
                    </div>
                    <div className="grid grid-cols-2 gap-3 sm:gap-4 text-xs sm:text-sm">
                      <div>
                        <p className="font-bold text-gray-600">P/L</p>
                        <p className={getColorClass(empresa.pl, "pl")}>{formatValor(empresa.pl)}</p>
                      </div>
                      <div>
                        <p className="font-bold text-gray-600">ROE</p>
                        <p className={getColorClass(empresa.roe, "roe")}>{formatValor(empresa.roe, true)}</p>
                      </div>
                      <div>
                        <p className="font-bold text-gray-600">DY</p>
                        <p className={getColorClass(empresa.dy, "dy")}>{formatValor(empresa.dy, true)}</p>
                      </div>
                      <div>
                        <p className="font-bold text-gray-600">P/S</p>
                        <p className={getColorClass(empresa.ps, "ps")}>{formatValor(empresa.ps)}</p>
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => navigate(`/empresa/${empresa.ticker}`)}
                    className="mt-3 sm:mt-4 text-xs sm:text-sm px-3 py-1 rounded-md bg-green-500 text-white hover:bg-green-600 transition-colors"
                  >
                    Ver mais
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