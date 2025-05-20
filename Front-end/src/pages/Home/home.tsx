import React from "react";
import { useNavigate } from "react-router-dom";
import { HiOutlineSearch } from "react-icons/hi";
import illustration from "/amico.svg";
import illustrationdark from "/darkmico.svg"
import CardHome from "./cardhome";
import Sob from "./sobre";
import Contatos from "./contato";
import { useTheme } from "../../ThemeContext";

const Home: React.FC = () => {
  const navigate = useNavigate();
  const { isDarkMode } = useTheme();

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
              <h1 className={`text-[34px] md:text-[40px] font-bold leading-tight ${
                  isDarkMode ? "text-[#529437]" : "text-[#0A0E0A]"
                }`}>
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
                className={`bg-[#6ad152] text-white px-4 py-2 rounded-md hover:bg-[#5cc746] transition w-fit mx-auto md:mx-0 mt-2 ${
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
        <div className="flex flex-col sm:flex-row gap-2 w-full max-w-screen-xl px-4 md:px-4 mx-auto order-3 mt-4 mb-8">
          <div
            className={`flex items-center border rounded-[15px] px-1 py-1 flex-1 ${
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
              className={`w-full text-base outline-none ${
                isDarkMode ? "text-[#FFFFFF] placeholder-[#FFFFFF]" : ""
              }`}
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
        </div>
      </section>
      <CardHome isDarkMode={isDarkMode} />
      <Sob isDarkMode={isDarkMode} />
      <Contatos isDarkMode={isDarkMode} />
    </>
  );
};

export default Home;