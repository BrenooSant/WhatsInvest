import React from "react";
import { useNavigate } from "react-router-dom";
import { HiOutlineSearch } from "react-icons/hi";
import illustration from "/amico.svg";
import CardHome from "./cardhome";
import Sob from "./sobre";
import Contatos from "./contato";

const Home: React.FC = () => {
  const navigate = useNavigate();

  return (
    <>
      {/* Hero Section */}
      <section className="flex flex-col items-center gap-4 px-2 md:px-2 py-2 bg-[#f5f5f5]">
        {/* Container principal: duas colunas no desktop, empilhado no mobile */}
        <div className="flex flex-col md:flex-row w-full gap-4">
          {/* Coluna esquerda: texto + botão */}
          <div className="flex flex-col flex-1 w-full max-w-2xl order-1">
            <div className="flex flex-col gap-2 items-center md:items-start text-center md:text-left ml-0 md:ml-35">
              <h1 className="text-[32px] md:text-[40px] font-semibold text-[#2d2d2d] leading-tight">
                Descubra oportunidades na bolsa com inteligência.
              </h1>
              <h4 className="text-[#6b6b6b] text-base md:text-lg font-normal leading-snug">
                Dados financeiros claros, atualizados <br className="hidden md:block" />
                e com análise automatizada.
              </h4>
              <button
                onClick={() => navigate("/empresas")}
                className="bg-[#6ad152] text-white px-4 py-2 rounded-md hover:bg-[#5cc746] transition w-fit mx-auto md:mx-0 mt-2"
              >
                Explorar empresas
              </button>
            </div>
          </div>

          {/* Coluna direita: imagem */}
          <div className="flex justify-center flex-1 order-2">
            <img
              src={illustration}
              alt="Ilustração"
              className="w-full max-w-[320px] md:max-w-[320px]"
            />
          </div>
        </div>

        {/* Barra de busca */}
        <div className="flex flex-col sm:flex-row gap-2 w-full max-w-screen-xl px-4 md:px-4 mx-auto order-3 mt-4 mb-8">
          <div className="flex items-center border border-[#594F4F] rounded-[15px] px-1 py-1 flex-1 bg-white">
            <HiOutlineSearch className="text-xl text-[#999] mr-2" />
            <input
              type="text"
              placeholder="Procurar Empresa"
              className="w-full text-base outline-none bg-transparent"
            />
          </div>
          <button
            onClick={() => navigate("/empresas")}
            className="bg-[#6ad152] text-white px-3 py-1 rounded-[8px] hover:bg-[#5cc746] transition whitespace-nowrap"
          >
            Buscar
          </button>
        </div>
      </section>

      {/* Cards de empresas e seções adicionais */}
      <CardHome />
      <Sob />
      <Contatos />
    </>
  );
};

export default Home;
