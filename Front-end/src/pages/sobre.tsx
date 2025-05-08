import React from "react";
import icon from "/Group.svg";

const Sob = () => {
  return (
    <section className="flex flex-col md:flex-row items-center justify-between px-6 md:px-24 py-20 bg-[#f5f5f5]" id="sobre">
      {/* Texto */}
      <div className="md:w-2/3 space-y-4 text-gray-800 ml-12">
        <h2 className="text-4xl font-extrabold underline underline-offset-8 decoration-[#5fc453] mb-6">
          Quem somos?
        </h2>
        <p className="text-lg leading-relaxed font-medium">
          Na WhatsInvest, nós acreditamos que o futuro financeiro de cada pessoa começa
          com uma escolha: acessar informações de qualidade de forma simples e eficiente.
        </p>
        <p className="text-lg leading-relaxed font-medium">
          Por isso, criamos uma plataforma pensada para você que quer acompanhar ações e empresas sem complicação.
        </p>
        <p className="text-lg leading-relaxed font-medium">
          Em poucos cliques, você visualiza os dados que realmente importam, atualizados,
          organizados e prontos para ajudar você a investir com mais confiança.
        </p>
        <p className="text-lg leading-relaxed font-medium max-w-230">
          Seja no começo da sua jornada ou no aperfeiçoamento da sua estratégia de investimentos,
          a WhatsInvest é o seu parceiro ideal: prático, intuitivo e sempre ao seu lado.
        </p>
      </div>

      {/* Ícone */}
      <div className="md:w-1/3 md:mt-0 flex justify-center mr-48">
        <img
          src={icon}
          alt="Ícone de crescimento"
          className="w-[400px] h-auto object-contain"
        />
      </div>
    </section>
  );
};

export default Sob;
