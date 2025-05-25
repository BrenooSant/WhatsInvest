import axios from "axios";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronDown, ChevronUp } from "lucide-react";
import { useTheme } from "../ThemeContext";

interface EmpresaData {
  nome: string;
  ticker: string;
  preco: number;
  pl: number;
  roe: number;
  dy: number;
  ps: number;
  variacao: number;
}

const BRAPI_TOKEN = "nRWJbH5Bp5SGETJjtpSrNi";
const BACKEND_URL = "http://localhost:8000";


const TICKERS: string[] = [
  "RRRP3", "TTEN3", "AERI3", "TIET11", "TIET3", "TIET4", "AGXY3", "ALLD3", "ALPA3", "ALPA4",
  "AVLL3", "ALUP11", "ALUP3", "ALUP4", "ABEV3", "AMBP3", "ANIM3", "ARZZ3", "ARML3", "CRFB3",
  "ATOM3", "AURE3", "AZUL4", "BTOW3", "B3SA3", "ABCB4", "BMGB4", "BBDC3", "BBDC4", "BPAC11",
  "BPAC3", "BPAC5", "BBAS3", "BPAN4", "PINE3", "PINE4", "SANB11", "SANB3", "SANB4", "BRSR3",
  "BRSR5", "BRSR6", "BBSE3", "BMOB3", "BSEV3", "BLAU3", "SOJA3", "BOAS3", "BOBR3", "BOBR4",
  "BRML3", "BRBI11", "BRPR3", "BRAP3", "BRAP4", "BBRK3", "AGRO3", "BRKM3", "BRKM5", "BRKM6",
  "BRFS3", "BRIT3", "CEAB3", "CXSE3", "CAML3", "CBAV3", "CCRO3", "CNTO3", "AALR3", "PCAR3",
  "PCAR4", "CMIG3", "CMIG4", "CEPE3", "CEPE5", "CEPE6", "COCE3", "COCE5", "COCE6", "FESA3",
  "FESA4", "CGAS3", "CGAS5", "LCAM3", "SBSP3", "CSMG3", "SAPR11", "SAPR3", "SAPR4", "CSNA3",
  "CTNM3", "CTNM4", "TRPL3", "TRPL4", "CIEL3", "CLSA3", "COGN3", "TEND3", "CSAN3", "CPFE3",
  "CREM3", "CSED3", "CMIN3", "CARD3", "CURY3", "CVCB3", "CYRE3", "CCPR3", "DMVF3", "DESK3",
  "DXCO3", "DIRR3", "DMMO3", "DOTZ3", "DAGB33", "ECOR3", "ENBR3", "ELEK3", "ELEK4", "ELET3",
  "ELET6", "ELMD3", "ELPL3", "EMBR3", "ENAT3", "ENGI11", "ENGI3", "ENGI4", "ENEV3", "EGIE3",
  "ENJU3", "EQTL3", "ESPA3", "ALPK3", "ETER3", "EUCA3", "EUCA4", "EVEN3", "BAUH3", "BAUH4",
  "EZTC3", "FHER3", "FLRY3", "POWE3", "FRAS3", "GFSA3", "GSHP3", "GGBR3", "GGBR4", "NINJ3",
  "GOLL4", "CGRA3", "CGRA4", "GRND3", "GGPS3", "GMAT3", "SOMA3", "VAMO3", "GUAR3", "GUAR4",
  "HAPV3", "HBRE3", "HBOR3", "HGTX3", "HBSA3", "MATD3", "HOOT3", "HOOT4", "HYPE3", "IDNT3",
  "IGTA3", "ROMI3", "IFCM3", "PARD3", "INTB3", "MYPK3", "IRBR3", "ITUB3", "ITUB4", "ITSA3",
  "ITSA4", "JALL3", "JBSS3", "JHSF3", "JSLG3", "CTKA3", "CTKA4", "KEPL3", "KLBN11", "KLBN3",
  "KLBN4", "KRSA3", "LAVV3", "LIGT3", "LINX3", "LVTC3", "RENT3", "LWSA3", "LOGG3", "LOGN3",
  "LAME3", "LAME4", "AMAR3", "LREN3", "LPSB3", "LUPA3", "MDIA3", "MGLU3", "MAGG3", "LEVE3",
  "ESTR3", "ESTR4", "POMO3", "POMO4", "MRFG3", "CASH3", "MELK3", "FRIO3", "GOAU3", "GOAU4",
  "MILS3", "BEEF3", "MTRE3", "MMXM3", "MBLY3", "MODL11", "MOSI3", "MDNE3", "MOVI3", "MRVE3",
  "MLAS3", "MULT3", "MPLU3", "MNDL3", "NAFG3", "NAFG4", "NTCO3", "NEOE3", "NGRD3", "GNDI3",
  "MEAL3", "OPCT3", "ODPV3", "OIBR3", "OIBR4", "ONCO3", "ORVR3", "OSXB3", "OFSA3", "PGMN3",
  "PMAM3", "PDGR3", "RECV3", "PRIO3", "PETR3", "PETR4", "PETZ3", "PLPL3", "PSSA3", "PTBL3",
  "POSI3", "PRNR3", "PFRM3", "QUAL3", "LJQQ3", "RADL3", "RAIZ4", "RAPT3", "RAPT4", "RCSL3",
  "RCSL4", "RDOR3", "REDE3", "RPMG3", "RNEW11", "RNEW3", "RNEW4", "LLIS3", "GEPA3", "GEPA4",
  "RSID3", "RAIL3", "STBP3", "SCAR3", "SMTO3", "SLED3", "SLED4", "SHUL3", "SHUL4", "SEQL3",
  "SEER3", "SIMH3", "SQIA3", "SLCE3", "SMFT3", "SMLS3", "SEDU3", "SSBR3", "SGPS3", "SULA11",
  "SULA3", "SULA4", "SUZB3", "SHOW3", "TASA3", "TASA4", "TRAD3", "TECN3", "TCSA3", "TCNO3",
  "TCNO4", "TGMA3", "TEGA3", "TEKA3", "TEKA4", "VIVT3", "VIVT4", "TESA3", "TIMP3", "TOTS3",
  "TFCO4", "TAEE11", "TAEE3", "TAEE4", "TRIS3", "TPIS3", "TUPY3", "UGPA3", "UCAS3", "FIQE3",
  "UNIP3", "UNIP5", "UNIP6", "USIM3", "USIM5", "USIM6", "VALE3", "VLID3", "VIIA3", "VBBR3",
  "VITT3", "VIVA3", "VVEO3", "VULC3", "WEGE3", "WEST3", "WHRL3", "WHRL4", "WSON33", "WIZC3",
  "YDUQ3", "ZAMP3"
];


const BATCH_SIZE = 35;

function chunkArray<T>(arr: T[], size: number): T[][] {
  const result = [];
  for (let i = 0; i < arr.length; i += size) {
    result.push(arr.slice(i, i + size));
  }
  return result;
}

function calculateDividendYield(dividends: any[], price: number) {
  if (!dividends || price === 0) return 0;
  const oneYearAgo = new Date();
  oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);

  let totalDividends = 0;
  for (const d of dividends) {
    if (d.paymentDate) {
      const paymentDate = new Date(d.paymentDate);
      if (paymentDate >= oneYearAgo && paymentDate <= new Date()) {
        totalDividends += d.rate;
      }
    }
  }
  return totalDividends > 0 ? (totalDividends / price) * 100 : 0;
}

export default function EmpresaLista() {
  const [empresas, setEmpresas] = useState<EmpresaData[]>([]);
  const [empresasFiltradas, setEmpresasFiltradas] = useState<EmpresaData[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [busca, setBusca] = useState("");
  const [carregados, setCarregados] = useState(0);
  const navigate = useNavigate();
  const { isDarkMode } = useTheme();

  useEffect(() => {
    let mounted = true;

    async function fetchBatch(batch: string[]): Promise<EmpresaData[]> {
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
          const ps = marketCap && totalRevenue ? marketCap / totalRevenue : 0;

          const roeRaw = financial.returnOnEquity;
          const roe = roeRaw !== undefined && roeRaw !== null ? roeRaw * 100 : 0;

          const keyStats = result.defaultKeyStatistics || {};
          const eps = keyStats.trailingEps;
          const price = financial.currentPrice ?? result.regularMarketPrice ?? 0;
          const pl = eps && eps !== 0 ? price / eps : 0;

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
            variacao: result.regularMarketChangePercent ?? 0,
          } as EmpresaData;
        } catch (err) {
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
        }
        
        // Delay entre batches para evitar rate limit
        if (i < batches.length - 1) {
          await new Promise(resolve => setTimeout(resolve, 300));
        }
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

const handleBusca = (termo: string) => {
  const filtro = termo.toLowerCase();
  const filtradas = empresas.filter(
    (empresa) =>
      (empresa.nome && empresa.nome.toLowerCase().includes(filtro)) || 
      (empresa.ticker && empresa.ticker.toLowerCase().includes(filtro))
  );
  setEmpresasFiltradas(filtradas);
};

const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
  setBusca(e.target.value);
  handleBusca(e.target.value);
};

const getColorClass = (valor: number | null, isPercent = false) => {
  if (valor === null) return "";
  if (isPercent) return valor > 0 ? "text-green-500" : "text-red-600";
  return valor > 0 && valor < 50 ? "text-green-500" : "text-red-600";
};

const formatValor = (valor: number | null, isPercent = false) => {
  if (valor === null) return "N/A";
  return isPercent ? 
    `${valor.toFixed(2).replace(".", ",")}%` : 
    valor.toFixed(2).replace(".", ",");
};

if (erro) {
  return (
    <div className={`flex flex-col items-center justify-center min-h-screen ${
      isDarkMode ? "bg-[#01221B] text-white" : "bg-[#f5f5f5] text-black"
    }`}>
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
    <div className={`flex flex-col items-center justify-center min-h-screen ${
      isDarkMode ? "bg-[#01221B] text-white" : "bg-[#f5f5f5] text-black"
    }`}>
      <p>Carregando dados... {carregados} de {TICKERS.length}</p>
      <progress
        className="w-96 h-3 mt-2"
        max={TICKERS.length}
        value={carregados}
      ></progress>
      <p className="mt-2 text-sm text-gray-500">
        Isso pode levar alguns segundos devido ao grande número de empresas
      </p>
    </div>
  );
}

if (empresas.length === 0 && !carregando) {
  return (
    <div className={`flex flex-col items-center justify-center min-h-screen ${
      isDarkMode ? "bg-[#01221B] text-white" : "bg-[#f5f5f5] text-black"
    }`}>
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
    <div className={`min-h-screen pt-0 ${isDarkMode ? "bg-[#01221B]" : "bg-[#f5f5f5]"}`}>
      <div className="container mx-auto px-4 sm:px-8 lg:px-20">
        <div className="flex items-center justify-center mb-9">
          <input
            type="text"
            placeholder="Procurar Empresa"
            value={busca}
            onChange={handleInputChange}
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
  <div className={`min-h-screen pt-0 ${isDarkMode ? "bg-[#01221B]" : "bg-[#f5f5f5]"}`}>
    <div className="container mx-auto px-4 sm:px-8 lg:px-20">
      <div className="flex items-center justify-center mb-9">
        <input
          type="text"
          placeholder="Procurar Empresa"
          value={busca}
          onChange={handleInputChange}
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

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 gap-4 justify-center place-items-center">
        {empresasFiltradas.map((empresa) => {
          const precoColor = empresa.variacao >= 0 ? "text-green-600" : "text-red-600";
          const chevronIcon =
            empresa.variacao >= 0 ? (
              <ChevronUp size={20} className={precoColor} />
            ) : (
              <ChevronDown size={20} className={precoColor} />
            );

          return (
            <div
              key={empresa.ticker}
              onClick={() => navigate(`/empresa/${empresa.ticker}`)}
              className={`cursor-pointer border rounded-2xl p-6 shadow-sm w-full max-w-[500px] h-[180px] hover:shadow-md transition ${
                isDarkMode
                  ? "border-[#EDFDFD] bg-gradient-to-tl from-[#26a48b7f] to-[#27413cbd] text-white hover:from-[#26a48b] hover:to-[#27413c]"
                  : "border-gray-400 bg-white text-black hover:bg-gray-50"
              }`}
            >
              <div className="flex justify-between items-start mb-2 ml-2">
                <div className="max-w-[70%]">
                  <h2
                    className={`text-xl font-medium leading-tight truncate ${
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

              <hr className={`my-4 ${isDarkMode ? "border-[#EDFDFD]" : "border-gray-200"}`} />

              <div className="grid grid-cols-4 gap-2 text-center text-sm">
                <div>
                  <p className={`font-bold ${
                    isDarkMode ? "text-[#D6EFCD]" : "text-gray-600"
                  } mb-1`}>
                    P/L
                  </p>
                  <p className={getColorClass(empresa.pl)}>
                    {formatValor(empresa.pl)}
                  </p>
                </div>
                <div>
                  <p className={`font-bold ${
                    isDarkMode ? "text-[#D6EFCD]" : "text-gray-600"
                  } mb-1`}>
                    ROE
                  </p>
                  <p className={getColorClass(empresa.roe, true)}>
                    {formatValor(empresa.roe, true)}
                  </p>
                </div>
                <div>
                  <p className={`font-bold ${
                    isDarkMode ? "text-[#D6EFCD]" : "text-gray-600"
                  } mb-1`}>
                    DY
                  </p>
                  <p className={getColorClass(empresa.dy, true)}>
                    {formatValor(empresa.dy, true)}
                  </p>
                </div>
                <div>
                  <p className={`font-bold ${
                    isDarkMode ? "text-[#D6EFCD]" : "text-gray-600"
                  } mb-1`}>
                    P/VP
                  </p>
                  <p className={getColorClass(empresa.ps)}>
                    {formatValor(empresa.ps)}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  </div>
);
}