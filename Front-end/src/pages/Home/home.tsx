import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { HiOutlineSearch } from "react-icons/hi";
import { debounce } from "lodash";
import illustration from "/amico.svg";
import illustrationdark from "/darkmico.svg";
import CardHome from "./cardhome";
import Sob from "./sobre";
import Contatos from "./contato";
import { useTheme } from "../../ThemeContext";

// Lista de tickers (reutilizada do código anterior)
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
  "WEGE3", "WEST3", "WHRL3", "WHRL4", "WIZC3", "YDUQ3", "ZAMP3"
];

const Home: React.FC = () => {
  const navigate = useNavigate();
  const { isDarkMode } = useTheme();
  const [busca, setBusca] = useState("");
  const [empresasFiltradas, setEmpresasFiltradas] = useState<string[]>([]);
  const [mostrarDropdown, setMostrarDropdown] = useState(false);

  // Função de busca com debounce
  const handleBusca = debounce((termo: string) => {
    const filtro = termo.toLowerCase();
    const filtradas = TICKERS.filter((ticker) =>
      ticker.toLowerCase().includes(filtro)
    );
    setEmpresasFiltradas(filtradas);
    setMostrarDropdown(termo.length > 0 && filtradas.length > 0);
  }, 300);

  // Manipula mudanças no input
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const termo = e.target.value;
    setBusca(termo);
    handleBusca(termo);
  };

  // Limpa a busca
  const limparBusca = () => {
    setBusca("");
    setEmpresasFiltradas([]);
    setMostrarDropdown(false);
  };

  // Navega para a página da empresa ao selecionar
  const selecionarEmpresa = (ticker: string) => {
    navigate(`/empresa/${ticker}`);
    limparBusca();
  };

  // Fecha o dropdown ao clicar fora
  useEffect(() => {
    const handleClickFora = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (!target.closest(".search-container")) {
        setMostrarDropdown(false);
      }
    };
    document.addEventListener("click", handleClickFora);
    return () => document.removeEventListener("click", handleClickFora);
  }, []);

  return (
    <>
      <section
        className={`flex flex-col items-center gap-4 px-2 md:px-2 py-2 ${
          isDarkMode ? "bg-[#01221B] text-white" : "bg-[#f5f5f5] text-[#2d2d2d]"
        }`}
      >
        <div className="flex flex-col md:flex-row w-full gap-4">
          <div className="flex flex-col flex-1 w-full max-w-2xl order-1">
            <div className="flex flex-col gap-2 items-center md:items-start text-center md:text-left ml-0 md:ml-35">
              <h1
                className={`text-[34px] md:text-[40px] font-bold leading-tight ${
                  isDarkMode ? "text-[#51ad2d]" : "text-[#0A0E0A]"
                }`}
              >
                Descubra oportunidades na bolsa com inteligência.
              </h1>
              <h4
                className={`text-base md:text-lg font-normal leading-snug ${
                  isDarkMode ? "text-[#D6EFCD]" : "text-[#6b6b6b]"
                }`}
              >
                Dados financeiros claros, atualizados{" "}
                <br className="hidden md:block" />
                e com análise automatizada.
              </h4>
              <button
                onClick={() => navigate("/empresas")}
                className={`bg-[#6ad152] text-white px-4 py-2 rounded-md hover:bg-[#5cc746] transition w-fit mx-auto md:mx-0 mt-2 mb-6 ${
                  isDarkMode ? "hover:bg-[#00FF51]" : ""
                }`}
              >
                Explorar empresas
              </button>
            </div>
          </div>
          <div className="flex justify-center flex-1 order-2">
            <img
              src={isDarkMode ? illustrationdark : illustration}
              alt="Ilustração"
              className="w-full max-w-[320px] md:max-w-[320px]"
            />
          </div>
        </div>
        <div className="flex flex-col sm:flex-row gap-2 w-full max-w-screen-xl px-4 md:px-4 mx-auto order-3 mt-7 mb-3 relative search-container">
          <div
            className={`flex items-center border rounded-[15px] px-1 py-1 flex-1 mb-1 ${
              isDarkMode
                ? "border-[#EDFDFD] bg-[#01221B]"
                : "border-[#594F4F] bg-white"
            }`}
            >
            <HiOutlineSearch
              className={`text-xl mr-2 ml-3 ${
                isDarkMode ? "text-[#D6EFCD]" : "text-[#999]"
              }`}
            />
            <input
              type="text"
              placeholder="Procurar Empresa"
              value={busca}
              onChange={handleInputChange}
              className={`w-full text-base outline-none  ${
                isDarkMode ? "text-[#FFFFFF] placeholder-[#FFFFFF]" : ""
              }`}
              aria-label="Procurar por nome ou ticker da empresa"
            />
          </div>
          <button
            onClick={() => navigate("/empresas")}
            className={`bg-[#6ad152] text-white px-3 py-1 rounded-[8px] hover:bg-[#5cc746] transition whitespace-nowrap ${
              isDarkMode ? "hover:bg-[#00FF51]" : ""
            }`}
          >
            Buscar
          </button>
          {mostrarDropdown && (
            <div
              className={`absolute top-full mt-2 w-full max-w-screen-xl rounded-[15px] shadow-md max-h-60 overflow-y-auto z-10 ${
                isDarkMode ? "bg-[#27413c] text-white" : "bg-white text-black"
              }`}
            >
              {empresasFiltradas.length > 0 ? (
                empresasFiltradas.map((ticker) => (
                  <div
                    key={ticker}
                    onClick={() => selecionarEmpresa(ticker)}
                    className={`px-4 py-2 cursor-pointer hover:bg-[#6ad152] hover:text-white transition ${
                      isDarkMode ? "hover:bg-[#00FF51]" : ""
                    }`}
                    role="button"
                    tabIndex={0}
                    onKeyPress={(e) => e.key === "Enter" && selecionarEmpresa(ticker)}
                  >
                    {ticker}
                  </div>
                ))
              ) : (
                <div className="px-4 py-2 text-center">
                  Nenhuma empresa encontrada para "{busca}"
                </div>
              )}
            </div>
          )}
        </div>
      </section>
      <CardHome />
      <Sob isDarkMode={isDarkMode} />
      <Contatos isDarkMode={isDarkMode} />
    </>
  );
};

export default Home;