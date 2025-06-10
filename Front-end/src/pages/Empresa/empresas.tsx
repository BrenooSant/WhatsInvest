import axios from "axios";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronDown, ChevronUp } from "lucide-react";
import { useTheme } from "../../ThemeContext";
import { debounce } from "lodash";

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
const TICKERS: string[] = [
  "TTEN3", "AERI3", "AGXY3", "ALLD3", "ALPA3", "ALPA4", "AVLL3", "ALUP11", "ALUP3", "ALUP4",
  "ABEV3", "AMBP3", "ANIM3", "ARML3", "CRFB3", "AURE3", "AZUL4", "B3SA3", "ABCB4", "BMGB4",
  "BBDC3", "BBDC4", "BPAC11", "BPAC3", "BPAC5", "BBAS3", "BPAN4", "PINE3", "PINE4", "SANB11",
  "SANB3", "SANB4", "BRSR3", "BRSR5", "BRSR6", "BBSE3", "BMOB3", "BLAU3", "SOJA3", "BOBR3",
  "BOBR4", "BRBI11", "BRPR3", "BRAP3", "BRAP4", "AGRO3", "BRKM3", "BRKM5", "BRKM6", "BRFS3",
  "CEAB3", "CXSE3", "CAML3", "CBAV3", "CCRO3", "AALR3", "PCAR3", "CMIG3", "CMIG4", "COCE3",
  "COCE5", "COCE6", "FESA3", "FESA4", "CGAS3", "CGAS5", "SBSP3", "CSMG3", "SAPR11", "SAPR3",
  "SAPR4", "CSNA3", "CTNM3", "CTNM4", "COGN3", "TEND3", "CSAN3", "CPFE3", "CREM3", "CSED3",
  "CMIN3", "CURY3", "CVCB3", "CYRE3", "DMVF3", "DESK3", "DXCO3", "DIRR3", "DOTZ3", "DAGB33",
  "ECOR3", "ELET3", "ELET6", "ELMD3", "EMBR3", "ENGI11", "ENGI3", "ENGI4", "ENEV3", "EGIE3",
  "ENJU3", "EQTL3", "ESPA3", "ALPK3", "ETER3", "EUCA3", "EUCA4", "EVEN3", "BAUH3", "BAUH4",
  "EZTC3", "FHER3", "FLRY3", "FRAS3", "GFSA3", "GSHP3", "GGBR3", "GGBR4", "GOLL4", "CGRA3",
  "CGRA4", "GRND3", "GGPS3", "GMAT3", "VAMO3", "GUAR3", "HAPV3", "HBRE3", "HBOR3", "HBSA3",
  "MATD3", "HOOT3", "HOOT4", "HYPE3", "ROMI3", "IFCM3", "INTB3", "MYPK3", "IRBR3", "ITUB3",
  "ITUB4", "ITSA3", "ITSA4", "JALL3", "JBSS3", "JHSF3", "JSLG3", "CTKA3", "CTKA4", "KEPL3",
  "KLBN11", "KLBN3", "KLBN4", "KRSA3", "LAVV3", "LIGT3", "LVTC3", "RENT3", "LWSA3", "LOGG3",
  "LOGN3", "AMAR3", "LREN3", "LPSB3", "LUPA3", "MDIA3", "MGLU3", "LEVE3", "ESTR3", "ESTR4",
  "POMO3", "POMO4", "MRFG3", "CASH3", "MELK3", "FRIO3", "GOAU3", "GOAU4", "MILS3", "BEEF3",
  "MTRE3", "MBLY3", "MDNE3", "MOVI3", "MRVE3", "MLAS3", "MULT3", "MNDL3", "NTCO3", "NEOE3",
  "NGRD3", "MEAL3", "OPCT3", "ODPV3", "OIBR3", "OIBR4", "ONCO3", "ORVR3", "OSXB3", "OFSA3",
  "PGMN3", "PMAM3", "PDGR3", "RECV3", "PRIO3", "PETR3", "PETR4", "PETZ3", "PLPL3", "PSSA3",
  "PTBL3", "POSI3", "PRNR3", "PFRM3", "QUAL3", "LJQQ3", "RADL3", "RAIZ4", "RAPT3", "RAPT4",
  "RCSL3", "RCSL4", "RDOR3", "REDE3", "RPMG3", "RNEW11", "RNEW3", "RNEW4", "GEPA3", "GEPA4",
  "RSID3", "RAIL3", "STBP3", "SCAR3", "SMTO3", "SLED3", "SLED4", "SHUL3", "SHUL4", "SEQL3",
  "SEER3", "SIMH3", "SLCE3", "SMFT3", "SGPS3", "SUZB3", "SHOW3", "TASA3", "TASA4", "TRAD3",
  "TECN3", "TCSA3", "TGMA3", "TEKA3", "TEKA4", "VIVT3", "TOTS3", "TFCO4", "TAEE11", "TAEE3",
  "TAEE4", "TRIS3", "TPIS3", "TUPY3", "UGPA3", "UCAS3", "FIQE3", "UNIP3", "UNIP5", "UNIP6",
  "USIM3", "USIM5", "USIM6", "VALE3", "VLID3", "VBBR3", "VITT3", "VIVA3", "VVEO3", "VULC3",
  "WEGE3", "WEST3", "WHRL3", "WHRL4", "WIZC3", "YDUQ3", "ZAMP3",
];
const BATCH_SIZE = 35;
const ITENS_POR_PAGINA = Math.ceil(TICKERS.length / 10); 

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
  const [empresasFiltradas, setEmpresasFiltradas] = useState<EmpresaData[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [busca, setBusca] = useState("");
  const [carregados, setCarregados] = useState(0);
  const [paginaAtual, setPaginaAtual] = useState(1);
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
    setEmpresasFiltradas([]);
    setCarregados(0);

    try {
      const batches = chunkArray(TICKERS, BATCH_SIZE);
      let allEmpresas: EmpresaData[] = [];

      for (let i = 0; i < batches.length; i++) {
        if (!mounted) break;

        const batchEmpresas = await fetchBatch(batches[i]);
        if (!mounted) break;

        allEmpresas = [...allEmpresas, ...batchEmpresas];

        if (mounted) {
          setEmpresas(allEmpresas);
          setEmpresasFiltradas(allEmpresas);
          setCarregados(allEmpresas.length);

          // Verifica se a primeira página já pode ser exibida
          if (allEmpresas.length >= ITENS_POR_PAGINA && carregando) {
            setCarregando(false); // Desativa o estado de carregamento para exibir a primeira página
          }
        }

        if (i < batches.length - 1) {
          await new Promise((resolve) => setTimeout(resolve, 300));
        }
      }
    } catch (error) {
      console.error("Erro ao carregar empresas:", error);
      if (mounted) {
        setErro("Erro ao carregar dados das empresas. Tente recarregar a página.");
      }
    } finally {
      if (mounted && empresas.length >= ITENS_POR_PAGINA) {
        setCarregando(false); // Garante que o carregamento esteja desativado após completar
      }
    }
  }

  fetchAll();

  return () => {
    mounted = false;
  };
}, []);

  const handleBusca = debounce((termo: string) => {
    const filtro = termo.toLowerCase();
    const filtradas = empresas.filter(
      (empresa) =>
        (empresa.nome && empresa.nome.toLowerCase().includes(filtro)) ||
        (empresa.ticker && empresa.ticker.toLowerCase().includes(filtro))
    );
    setEmpresasFiltradas(filtradas);
    setPaginaAtual(1); // Reseta para a primeira página ao buscar
  }, 300);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setBusca(e.target.value);
    handleBusca(e.target.value);
  };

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

  // Lógica de paginação
  const totalPaginas = 10;
  const inicio = (paginaAtual - 1) * ITENS_POR_PAGINA;
  const fim = inicio + ITENS_POR_PAGINA;
  const empresasPaginadas = empresasFiltradas.slice(inicio, fim);

  const mudarPagina = (pagina: number) => {
    if (pagina >= 1 && pagina <= totalPaginas) {
      setPaginaAtual(pagina);
    }
  };

  if (erro) {
    return (
      <div
        className={`flex flex-col items-center justify-center min-h-screen ${
          isDarkMode ? "bg-[#01221B] text-white" : "bg-[#f5f5f5] text-black"
        }`}
      >
        <p className="text-red-500 text-center max-w-md">{erro}</p>
        <button
          onClick={() => window.location.reload()}
          className={`mt-4 px-4 py-2 rounded ${
            isDarkMode ? "bg-[#00FF51] text-white" : "bg-green-500 text-white"
          }`}
        >
          Recarregar Página
        </button>
      </div>
    );
  }

   if (carregando) {
    return (
      <div
        className={`flex flex-col items-center justify-center min-h-screen ${
          isDarkMode ? "bg-[#01221B] text-white" : "bg-[#f5f5f5] text-black"
        }`}
        aria-busy="true"
        aria-live="polite"
      >
         <div
          className={`w-15 h-15 mt-2 border-4 rounded-full animate-spin ${
            isDarkMode
              ? "border-[#00FF51] border-t-transparent"
              : "border-green-500 border-t-transparent"
          }`}
          aria-label={`Carregando ${carregados} de ${TICKERS.length} empresas`}
          ></div>
        <p className="mt-2 text-lg text-gray-500">
          Isso pode levar alguns segundos devido ao grande número de empresas
        </p>
      </div>
    );
  }
  if (empresas.length === 0 && !carregando) {
    return (
      <div
        className={`flex flex-col items-center justify-center min-h-screen ${
          isDarkMode ? "bg-[#01221B] text-white" : "bg-[#f5f5f5] text-black"
        }`}
      >
        <p>Nenhuma empresa foi carregada. Pode ser um problema temporário.</p>
        <button
          onClick={() => window.location.reload()}
          className={`mt-4 px-4 py-2 rounded ${
            isDarkMode ? "bg-[#00FF51] text-white" : "bg-green-500 text-white"
          }`}
        >
          Tentar Novamente
        </button>
      </div>
    );
  }

  if (empresasFiltradas.length === 0 && busca) {
    return (
      <div
        className={`min-h-screen pt-0 ${
          isDarkMode ? "bg-[#01221B]" : "bg-[#f5f5f5]"
        }`}
      >
        <div className="container mx-auto px-4 sm:px-8 lg:px-20">
          <div className="flex items-center justify-center mb-9">
            <input
              type="text"
              placeholder="Procurar Empresa"
              value={busca}
              onChange={handleInputChange}
              aria-label="Procurar por nome ou ticker da empresa"
              className={`w-full max-w-5xl px-4 py-2 border rounded-full focus:outline-none ${
                isDarkMode
                  ? "bg-[#27413c7f] border-[#EDFDFD] text-white"
                  : "border-gray-400 bg-white text-black"
              }`}
            />
          </div>
          <div className="flex flex-col items-center justify-center">
            <p className="text-lg mb-4">Nenhuma empresa encontrada para "{busca}"</p>
            <button
              onClick={() => setBusca("")}
              className={`px-4 py-2 rounded ${
                isDarkMode ? "bg-[#00FF51] text-white" : "bg-green-500 text-white"
              }`}
            >
              Limpar Busca
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`min-h-screen pt-0 ${
        isDarkMode ? "bg-[#01221B]" : "bg-[#f5f5f5]"
      }`}
    >
      <div className="container mx-auto px-4 sm:px-8 lg:px-20">
        <div className="flex items-center justify-center mb-6">
          <input
            type="text"
            placeholder="Procurar Empresa"
            value={busca}
            onChange={handleInputChange}
            aria-label="Procurar por nome ou ticker da empresa"
            className={`w-full max-w-5xl px-4 py-2 border rounded-full focus:outline-none ${
              isDarkMode
                ? "bg-[#27413c7f] border-[#EDFDFD] text-white"
                : "border-gray-400 bg-white text-black"
            }`}
          />
        </div>

        <div className="mb-4 flex justify-between items-center">
          {busca && (
            <button
              onClick={() => setBusca("")}
              className={`text-sm px-3 py-1 rounded ${
                isDarkMode ? "bg-[#27413c] text-[#D6EFCD]" : "bg-gray-200 text-gray-700"
              }`}
            >
              Limpar filtro
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 gap-y-10 justify-center place-items-center">
          {empresasPaginadas.map((empresa) => {
            const precoColor =
              empresa.variacao !== null && empresa.variacao >= 0
                ? "text-green-600"
                : "text-red-600";
            const chevronIcon =
              empresa.variacao !== null && empresa.variacao >= 0 ? (
                <ChevronUp size={20} className={precoColor} />
              ) : (
                <ChevronDown size={20} className={precoColor} />
              );

            return (
              <div
                key={empresa.ticker}
                onClick={() => navigate(`/empresa/${empresa.ticker}`)}
                onKeyPress={(e) =>
                  e.key === "Enter" && navigate(`/empresa/${empresa.ticker}`)
                }
                role="button"
                tabIndex={0}
                className={`border rounded-2xl p-8 shadow-md w-full max-w-[540px] h-[200px] ${
                  isDarkMode
                    ? "bg-[#27413c7f] border border-gray-300 text-white"
                    : "bg-white border-gray-300 text-black"
                }`}
              >
                <div className="flex justify-between items-start mb-2 ml-2">
                  <div className="max-w-[70%]">
                    <h2
                      className={`text-lg font-medium leading-tight truncate ${
                        isDarkMode ? "text-[#D6EFCD]" : "text-black"
                      }`}
                      title={empresa.nome}
                    >
                      {empresa.nome}
                    </h2>
                    <p
                      className={`text-sm mt-0.5 ${
                        isDarkMode ? "text-[#D6EFCD]" : "text-gray-500"
                      }`}
                    >
                      {empresa.ticker}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 text-xl font-semibold">
                    <span className={precoColor}>
                      {formatValor(empresa.preco)}
                    </span>
                    {chevronIcon}
                  </div>
                </div>

                <hr
                  className={`my-4 ${
                    isDarkMode ? "border-[#EDFDFD]" : "border-gray-200"
                  }`}
                />

                <div className="grid grid-cols-4 gap-2 text-center text-sm">
                  <div>
                    <p
                      className={`font-bold mt-2 ${
                        isDarkMode ? "text-[#D6EFCD]" : "text-gray-600"
                      }`}
                    >
                      P/L
                    </p>
                    <p className={getColorClass(empresa.pl, "pl")}>
                      {formatValor(empresa.pl)}
                    </p>
                  </div>
                  <div>
                    <p
                      className={`font-bold mt-2 ${
                        isDarkMode ? "text-[#D6EFCD]" : "text-gray-600"
                      }`}
                    >
                      ROE
                    </p>
                    <p className={getColorClass(empresa.roe, "roe")}>
                      {formatValor(empresa.roe, true)}
                    </p>
                  </div>
                  <div>
                    <p
                      className={`font-bold mt-2 ${
                        isDarkMode ? "text-[#D6EFCD]" : "text-gray-600"
                      }`}
                    >
                      DY
                    </p>
                    <p className={getColorClass(empresa.dy, "dy")}>
                      {formatValor(empresa.dy, true)}
                    </p>
                  </div>
                  <div>
                    <p
                      className={`font-bold mt-2 ${
                        isDarkMode ? "text-[#D6EFCD]" : "text-gray-600"
                      }`}
                    >
                      P/S
                    </p>
                    <p className={getColorClass(empresa.ps, "ps")}>
                      {formatValor(empresa.ps)}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Controles de Paginação */}
        <div className="flex flex-wrap justify-center items-center mt-8 gap-2 pb-8">
          <button
            onClick={() => mudarPagina(paginaAtual - 1)}
            disabled={paginaAtual === 1}
            className={`px-3 py-1.5 sm:px-4 sm:py-2 text-sm sm:text-base rounded transition ${
              isDarkMode
                ? `bg-[#27413c] text-[#D6EFCD] ${
                    paginaAtual === 1 ? "opacity-50 cursor-not-allowed" : "hover:bg-[#00FF51]"
                  }`
                : `bg-gray-200 text-gray-700 ${
                    paginaAtual === 1 ? "opacity-50 cursor-not-allowed" : "hover:bg-gray-300"
                  }`
            }`}
          >
            Anterior
          </button>

          {Array.from({ length: totalPaginas }, (_, i) => i + 1).map((pagina) => (
            <button
              key={pagina}
              onClick={() => mudarPagina(pagina)}
              className={`px-3 py-1.5 sm:px-4 sm:py-2 text-sm sm:text-base rounded transition ${
                pagina === paginaAtual
                  ? isDarkMode
                    ? "bg-[#00FF51] text-white"
                    : "bg-green-500 text-white"
                  : isDarkMode
                  ? "bg-[#27413c] text-[#D6EFCD] hover:bg-[#00FF51]"
                  : "bg-gray-200 text-gray-700 hover:bg-gray-300"
              }`}
            >
              {pagina}
            </button>
          ))}

          <button
            onClick={() => mudarPagina(paginaAtual + 1)}
            disabled={paginaAtual === totalPaginas}
            className={`px-3 py-1.5 sm:px-4 sm:py-2 text-sm sm:text-base rounded transition ${
              isDarkMode
                ? `bg-[#27413c] text-[#D6EFCD] ${
                    paginaAtual === totalPaginas ? "opacity-50 cursor-not-allowed" : "hover:bg-[#00FF51]"
                  }`
                : `bg-gray-200 text-gray-700 ${
                    paginaAtual === totalPaginas ? "opacity-50 cursor-not-allowed" : "hover:bg-gray-300"
                  }`
            }`}
          >
            Próxima
          </button>
        </div>
      </div>
    </div>
  );
}