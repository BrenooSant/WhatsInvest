import React, { useEffect } from "react";
import icon from "/Group.svg";
import { motion, useAnimation } from "framer-motion";
import { useInView } from "react-intersection-observer";
import { useTheme } from "../../ThemeContext"; // Ajuste o caminho conforme a estrutura do projeto

// Defina uma interface para as props
interface SobProps {
  isDarkMode: boolean;
}

const Sob: React.FC<SobProps> = ({ isDarkMode }) => {
  const controls = useAnimation();
  const [ref, inView] = useInView({
    threshold: 0.2,
    triggerOnce: true,
  });

  useEffect(() => {
    if (inView) {
      controls.start("visible");
    }
  }, [inView, controls]);

  const variants = {
    hidden: { opacity: 0, y: 60 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.9, ease: "easeOut" },
    },
  };

  return (
    <motion.section
      ref={ref}
      initial="hidden"
      animate={controls}
      variants={variants}
      className={`flex flex-col md:flex-row items-center justify-between px-6 md:px-24 py-15 ${
        isDarkMode ? "bg-[#01221B] text-white" : "bg-[#f5f5f5] text-gray-800"
      }`}
      id="sobre"
    >
      {/* Texto */}
      <div className="w-full md:w-2/3 space-y-4 text-center md:text-left md:ml-20">
        <h2
          className={`text-4xl font-semibold underline underline-offset-8 mb-8 ${
            isDarkMode ? "decoration-[#00FF51]" : "decoration-[#5fc453]"
          }`}
        >
          Quem somos?
        </h2>
        <p className={`text-lg leading-relaxed font-medium ${isDarkMode ? "text-[#D6EFCD]" : ""}`}>
          Na WhatsInvest, nós acreditamos que o futuro financeiro de cada pessoa começa
          com uma escolha: acessar informações de qualidade de forma simples e eficiente.
        </p>
        <p className={`text-lg leading-relaxed font-medium ${isDarkMode ? "text-[#D6EFCD]" : ""}`}>
          Por isso, criamos uma plataforma pensada para você que quer acompanhar ações e empresas sem complicação.
        </p>
        <p className={`text-lg leading-relaxed font-medium ${isDarkMode ? "text-[#D6EFCD]" : ""}`}>
          Em poucos cliques, você visualiza os dados que realmente importam, atualizados,
          organizados e prontos para ajudar você a investir com mais confiança.
        </p>
        <p
          className={`text-lg leading-relaxed font-medium max-w-230 mx-auto md:mx-0 ${
            isDarkMode ? "text-[#D6EFCD]" : ""
          }`}
        >
          Seja no começo da sua jornada ou no aperfeiçoamento da sua estratégia de investimentos,
          a WhatsInvest é o seu parceiro ideal: prático, intuitivo e sempre ao seu lado.
        </p>
      </div>

      {/* Ícone */}
      <div className="w-full md:w-1/3 mt-10 md:mt-0 flex justify-center md:justify-end md:mr-48">
        <img
          src={icon}
          alt="Ícone de crescimento"
          className="w-[300px] md:w-[400px] h-auto object-contain"
        />
      </div>
    </motion.section>
  );
};

// Wrapper para passar isDarkMode via ThemeContext
const SobWithTheme: React.FC = () => {
  const { isDarkMode } = useTheme();
  return <Sob isDarkMode={isDarkMode} />;
};

export default Sob;