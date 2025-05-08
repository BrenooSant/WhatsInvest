import React from "react";
import { useNavigate } from "react-router-dom";
import { HiOutlineSearch } from "react-icons/hi";
import illustration from "/amico.svg";
import CardHome from "./cardhome";
import Sob from "./sobre"
import Contatos from "./contato";

const Home: React.FC = () => {
  const navigate = useNavigate();

  return (
    <>
      {/* Hero Section */}
      <section className="flex flex-col items-center justify-between md:flex-row md:px-26 md:py-16 bg-[#f5f5f5]">
        {/* Lado esquerdo */}
        <div className="flex flex-col gap-3 w-[300px] -mt-[100px] flex-1">
          <h1 className="text-[40px] font-semibold text-[#2d2d2d] leading-none mb-8">
            Descubra oportunidades na bolsa com inteligência.
          </h1>

          <h4 className="text-[#6b6b6b] text-lg font-normal leading-[1.2] -mt-3 mb-3.5">
            Dados financeiros claros, atualizados <br /> e com análise automatizada
          </h4>

          <button
            onClick={() => navigate("/empresas")}
            className="bg-[#6ad152] text-white px-6 py-3 rounded-md mb-[4.2rem] w-fit hover:bg-[#5cc746] transition"
          >
            Explorar empresas
          </button>

          <div className="flex gap-4 w-320">
            <div className="flex items-center border border-[#594F4F] rounded-[15px] px-3 py-0 w-full">
              <HiOutlineSearch className="text-xl text-[#999] mr-2" />
              <input
                type="text"
                placeholder="Procurar Empresa"
                className="w-full text-base outline-none bg-transparent"
              />
            </div>

            <button
              onClick={() => navigate("/empresas")}
              className="bg-[#6ad152] text-white px-4 py-2 rounded-[8px] hover:bg-[#5cc746] transition">
              BUSCAR
            </button>
          </div>
        </div>

        {/* Lado direito */}
        <div className="flex justify-center mt-12 flex-1">
          <img
            src={illustration}
            alt="Ilustração"
            className="max-w-[22rem] w-full ml-40 -mt-[280px]"
          />
        </div>
      </section>

      {/* Cards de empresas */}
      <CardHome />
      <Sob />
      <Contatos />
    </>
  );
};

export default Home;
