import axios from "axios";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronDown, ChevronUp } from "lucide-react";
import { useTheme } from "../../ThemeContext";
import "./carousel.css";

interface Dividend {
  paymentDate?: string;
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
const TICKERS = ["BMKS3", "AMBP3", "SBSP3", "BAZA3", "EMBR3", "UNIP3", "VALE3", "ORVR3"];

function chunkArray<T>(arr: T[], size: number): T[][] {
  const result = [];
  for (let i = 0; i < arr.length; i += size) {
    result.push(arr.slice(i, i + size));
  }
  return result;
}

function calculateDividendYield(dividends: Dividend[], price: number | null) {
  if (!Array.isArray(dividends) || !price) return 0;
  const oneYearAgo = new Date("2024-03-12"); // Data fixa para o exemplo

  let totalDividends = 0;
  for (const d of dividends) {
    if (d.paymentDate && typeof d.rate === "number") {
      const paymentDate = new Date(d.paymentDate);
      if (
        !isNaN(paymentDate.getTime()) &&
        paymentDate >= oneYearAgo &&
        paymentDate <= new Date()
      ) {
        totalDividends += d.rate;
      }
    }
  }
  const dy = totalDividends > 0 ? (totalDividends / price) * 100 : 0;
  
  console.log(`DY Calculado: Total Dividendos = ${totalDividends}, Preço = ${price}, DY = ${dy.toFixed(2)}%`);
  return dy;
}

export default function EmpresaLista() {
  const [empresas, setEmpresas] = useState<EmpresaData[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [carregados, setCarregados] = useState(0);
  const navigate = useNavigate();
  const { isDarkMode } = useTheme();

  useEffect(() => {
    let mounted = true;

    async function fetchBatch(batch: string[]): Promise<EmpresaData[]> {
      if (!BRAPI_TOKEN) {
        console.error("BRAPI_TOKEN não configurado.");
        return [];
      }
      try {
        const requests = batch.map(async (ticker) => {
          try {
            const url = `https://brapi.dev/api/quote/${ticker}?modules=financialData,defaultKeyStatistics,incomeStatementHistory,balanceSheetHistory&dividends=true&token=${BRAPI_TOKEN}`;
            const res = await axios.get(url, { timeout: 10000 });

            if (!res.data?.results?.[0]) {
              console.warn(`Nenhum resultado para o ticker ${ticker}`);
              return null;
            }

            const result = res.data.results[0];
            const financial = result.financialData || {};

            const marketCap = result.marketCap;
            const totalRevenue = financial.totalRevenue;
            const ps = marketCap && totalRevenue ? marketCap / totalRevenue : null;

            const roeRaw = financial.returnOnEquity;
            const roe =
              roeRaw !== undefined && roeRaw !== null ? roeRaw * 100 : null;

            const keyStats = result.defaultKeyStatistics || {};
            const eps = keyStats.trailingEps;
            const price =
              result.regularMarketPrice ?? financial.currentPrice ?? null;
            const pl = eps && eps !== 0 && price ? price / eps : null;

            const dividends = result.dividendsData?.cashDividends || [];
            const dy = calculateDividendYield(dividends, price);

            return {
              nome: result.longName || result.shortName || result.symbol,
              ticker: result.symbol,
              preco: price,
              pl,
              roe,
              dy,
              ps,
              variacao: result.regularMarketChangePercent ?? null,
            } as EmpresaData;
          } catch (err: any) {
            if (err.response?.status === 429) {
              console.warn(`Rate limit para ${ticker}. Aguardando...`);
              await new Promise((resolve) => setTimeout(resolve, 1000));
              return null;
            }
            console.error(`Erro ao carregar ticker ${ticker}:`, err);
            return null;
          }
        });

        const dados = await Promise.all(requests);
        return dados.filter((d): d is EmpresaData => d !== null);
      } catch (error) {
        console.error("Erro no fetchBatch:", error);
        return [];
      }
    }

    async function fetchAll() {
      if (!mounted) return;

      setCarregando(true);
      setErro(null);
      setEmpresas([]);
      setCarregados(0);

      try {
        let allEmpresas: EmpresaData[] = [];

        const batches = chunkArray(TICKERS, 2);

        for (const batch of batches) {
          const batchData = await fetchBatch(batch);
          allEmpresas = [...allEmpresas, ...batchData];
          if (!mounted) break;

          setEmpresas(allEmpresas);
          setCarregados(allEmpresas.length);

          // Pequena pausa para evitar rate limit
          await new Promise((resolve) => setTimeout(resolve, 500));
        }
      } catch (error) {
        console.error("Erro ao carregar empresas:", error);
        if (mounted) {
          setErro("Erro ao carregar dados das empresas. Tente recarregar a página.");
        }
      } finally {
        if (mounted) {
          setCarregando(false);
        }
      }
    }

    fetchAll();

    return () => {
      mounted = false;
    };
  }, []);

  const getColorClass = (
    valor: number | null,
    metric: "pl" | "roe" | "dy" | "ps" | "variacao"
  ) => {
    if (valor === null) return "";
    if (metric === "variacao" || metric === "roe" || metric === "dy") {
      return valor > 0 ? "text-green-500" : "text-red-600";
    }
    if (metric === "pl") {
      return valor > 0 && valor < 30 ? "text-green-500" : "text-red-600";
    }
    if (metric === "ps") {
      return valor > 0 && valor < 10 ? "text-green-500" : "text-red-600";
    }
    return "";
  };

  const formatValor = (valor: number | null, isPercent = false) => {
    if (valor === null) return "00,00";
    return isPercent
      ? `${valor.toFixed(2).replace(".", ",")}%`
      : valor.toFixed(2).replace(".", ",");
  };

  return (
    <section className={`w-full py-6 sm:py-8 ${isDarkMode ? "bg-[#01221B] text-white" : "bg-[#f5f5f5] text-gray-800"}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <h2 className={`text-xl sm:text-2xl font-semibold mb-6 sm:mb-8 text-center sm:text-left ${isDarkMode ? "text-[#FFFFFF]" : "text-gray-800"}`}>
          Maiores cotações
        </h2>
        {carregando && (
          <p className="text-center mb-4">Carregando dados...</p>
        )}
        {erro && (
          <p className="text-center text-red-600 mb-4">{erro}</p>
        )}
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
                    <div className="grid grid-cols-2 gap-3 sm:gap-4 text-sm sm:text-sm mt-2">
                      <div>
                        <p className="font-bold  text-gray-600">P/L</p>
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
}
